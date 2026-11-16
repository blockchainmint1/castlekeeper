import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMyWallet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const w = await import("@/lib/txc-wallet.server");
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!w.seedConfigured()) return { configured: false as const, isAdmin: Boolean(isAdmin) };
    const wallet = await w.ensureWallet(context.userId);
    const [onChain, available, settings, price] = await Promise.all([w.getBalance(context.userId), w.availableBalance(context.userId), w.getSettings(), w.getLiveTxcPrice()]);
    const { data: ledger } = await context.supabase
      .from("credit_ledger").select("id, kind, txc, usd, usd_rate, feature, notes, reference, created_at")
      .eq("user_id", context.userId).order("created_at", { ascending: false }).limit(100);
    const { data: purchases } = await context.supabase
      .from("card_purchases").select("id, usd, txc, status, payout_txid, created_at")
      .eq("user_id", context.userId).order("created_at", { ascending: false }).limit(20);
    return {
      purchases: (purchases ?? []).map((p) => ({ ...p, usd: Number(p.usd), txc: Number(p.txc) })),
      configured: true as const,
      isAdmin: Boolean(isAdmin),
      address: wallet.address,
      onChain, available,
      rate: price.usd, liveRate: price.live,
      lowBalanceTxc: settings.low_balance_txc,
      homeMonthUsd: settings.home_month_usd,
      ledger: (ledger ?? []).map((r) => ({ ...r, txc: Number(r.txc), usd: r.usd == null ? null : Number(r.usd), usd_rate: r.usd_rate == null ? null : Number(r.usd_rate) })),
    };
  });

async function assertAdmin(ctx: { supabase: { rpc: (fn: "has_role", a: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> }; userId: string }) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (!data) throw new Error("Admins only");
}

export const getBillingAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const w = await import("@/lib/txc-wallet.server");
    const [{ data: wallets }, { data: ledger }, { data: sweeps }] = await Promise.all([
      context.supabase.from("txc_wallets").select("user_id, address, derivation_index, created_at").order("derivation_index"),
      context.supabase.from("credit_ledger").select("user_id, kind, txc, usd").limit(100000),
      context.supabase.from("txc_sweeps").select("*").order("created_at", { ascending: false }).limit(20),
    ]);
    const seedConfigured = w.seedConfigured();
    const treasury = seedConfigured ? w.treasuryAddress() : null;
    const [settings, price, treasuryBalance] = await Promise.all([w.getSettings(), w.getLiveTxcPrice(), treasury ? w.addressBalance(treasury) : null]);
    const spent = new Map<string, number>();
    for (const r of ledger ?? []) if (r.kind === "charge") spent.set(r.user_id, (spent.get(r.user_id) ?? 0) - Number(r.txc));
    return {
      settings, price, seedConfigured, treasury, treasuryBalance,
      rpcConfigured: Boolean(process.env["TXC_RPC_URL"] && process.env["TXC_RPC_USER"] && process.env["TXC_RPC_PASS"]),
      sweeps: sweeps ?? [],
      wallets: (wallets ?? []).map((x) => ({ ...x, spentTxc: spent.get(x.user_id) ?? 0 })),
    };
  });

export const updateBillingSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    markup: z.number().positive().max(100),
    txc_usd_rate: z.number().positive(),
    free_txc: z.number().min(0).max(1000),
    low_balance_txc: z.number().min(0),
    home_month_usd: z.number().min(0).max(1000),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("billing_settings").update({ ...data, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const runSweep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    return (await import("@/lib/txc-wallet.server")).sweepToTreasury();
  });

export const scanNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const w = await import("@/lib/txc-wallet.server");
    const scan = await w.scanDeposits();
    const plans = await w.chargeHomePlans();
    return { ...scan, plans: plans.charged, settle: await w.settleCharges() };
  });

export const chargeMediaStorage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ mediaId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // RLS: the caller can only read their own media rows.
    const { data: m } = await context.supabase.from("log_media").select("id, size_bytes, log_entries(home_id)").eq("id", data.mediaId).maybeSingle();
    if (!m) return { ok: false };
    const w = await import("@/lib/txc-wallet.server");
    const homeId = (m.log_entries as { home_id: string } | null)?.home_id ?? null;
    await w.chargeStorage(context.userId, m.id, homeId, Number(m.size_bytes));
    return { ok: true };
  });

export const getMyMembership = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ environment: z.enum(["sandbox", "live"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { membershipActive } = await import("@/lib/billing-rules");
    const { data: s } = await context.supabase.from("subscriptions")
      .select("price_id, status, current_period_end, cancel_at_period_end, environment")
      .eq("user_id", context.userId).in("environment", [data.environment, "txc"])
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    return { active: membershipActive(s), sub: s };
  });

export const startMembershipFromCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ plan: z.enum(["monthly", "yearly"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const w = await import("@/lib/txc-wallet.server");
    try { await w.startTxcMembership(context.userId, data.plan); return { ok: true as const }; }
    catch (e) { const m = e instanceof Error ? e.message : String(e); return m === "NEED_CREDITS" ? { needCredits: true as const } : { error: m }; }
  });

export const getMembershipQuote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ plan: z.enum(["monthly", "yearly"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const w = await import("@/lib/txc-wallet.server");
    const { membershipTxc } = await import("@/lib/billing-rules");
    if (!w.seedConfigured()) return { configured: false as const };
    const [{ usd: rate }, available] = await Promise.all([w.getLiveTxcPrice(), w.availableBalance(context.userId)]);
    return { configured: true as const, txc: membershipTxc(rate, data.plan), available };
  });

export const setMembershipCancelled = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ cancel: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const w = await import("@/lib/txc-wallet.server");
    await w.setTxcMembershipCancelled(context.userId, data.cancel);
    return { ok: true };
  });
