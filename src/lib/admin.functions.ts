import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminMembership, cardTotals, requireAdminRole, spendableAdminBalance } from "@/lib/admin-reporting";

// Page through narrow projections rather than silently accepting the API's row cap.
async function collect<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const rows: T[] = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await read(start, start + 999);
    if (error) throw new Error("Admin records could not be loaded: " + error.message);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) return rows;
  }
}

export const getAdminOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(d => z.object({ search: z.string().max(160).default(""), page: z.number().int().min(1).default(1), tier: z.enum(["all", "free", "monthly", "yearly"]).default("all") }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdminRole(context);
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const wallet = await import("@/lib/txc-wallet.server");
    const users = [];
    for (let page = 1; ; page++) {
      const result = await db.auth.admin.listUsers({ page, perPage: 1000 });
      if (result.error) throw new Error("Member accounts could not be loaded.");
      users.push(...result.data.users);
      if (result.data.users.length < 1000) break;
    }
    const [homes, subs, wallets, ledger, purchases, telegram, email, logs, settings] = await Promise.all([
      collect((a,b) => db.from("homes").select("id,user_id").order("id").range(a,b)),
      collect((a,b) => db.from("subscriptions").select("id,user_id,price_id,status,current_period_end,cancel_at_period_end,environment,created_at").order("id").range(a,b)),
      collect((a,b) => db.from("txc_wallets").select("user_id,address").order("user_id").range(a,b)),
      collect((a,b) => db.from("credit_ledger").select("id,user_id,kind,txc,usd,reference,created_at").order("id").range(a,b)),
      collect((a,b) => db.from("card_purchases").select("id,user_id,environment,status,usd").order("id").range(a,b)),
      collect((a,b) => db.from("telegram_links").select("user_id,chat_enabled,notify_due,notify_overdue,notify_low_balance").order("user_id").range(a,b)),
      collect((a,b) => db.from("email_prefs").select("user_id,frequency,weekday,hour,timezone,last_sent_at").order("user_id").range(a,b)),
      collect((a,b) => db.from("log_entries").select("id,user_id,created_at").gte("created_at",new Date(Date.now()-30*86400000).toISOString()).order("id").range(a,b)),
      wallet.getSettings(),
    ]);
    const cutoff = Date.now() - 30 * 86400000;
    const active = new Set([...logs.map(r => r.user_id), ...ledger.filter(r => Date.parse(r.created_at) >= cutoff && r.kind === "charge").map(r => r.user_id)]);
    const all = users.map(u => {
      const member = adminMembership(subs.filter(s => s.user_id === u.id));
      const charges = ledger.filter(r => r.user_id === u.id && r.kind === "charge");
      const notifications = email.find(r => r.user_id === u.id);
      const tg = telegram.find(r => r.user_id === u.id);
      const name = typeof u.user_metadata?.["full_name"] === "string" ? u.user_metadata["full_name"] : typeof u.user_metadata?.["name"] === "string" ? u.user_metadata["name"] : "";
      return { id: u.id, name, email: u.email ?? "", joinedAt: u.created_at, lastSignIn: u.last_sign_in_at ?? null,
        homes: homes.filter(h => h.user_id === u.id).length, tier: member.tier, renewal: member.sub?.current_period_end ?? null, cancelling: member.sub?.cancel_at_period_end ?? false,
        address: wallets.find(w => w.user_id === u.id)?.address ?? null,
        spentTxc: charges.reduce((n,r) => n - Number(r.txc),0), chargedUsd: charges.reduce((n,r) => n + Number(r.usd ?? 0),0),
        purchasedUsd: cardTotals(purchases.filter(p => p.user_id === u.id)).deliveredUsd,
        emailFrequency: notifications?.frequency ?? "not configured", telegramLinked: Boolean(tg), telegramChat: tg?.chat_enabled ?? false,
        active: active.has(u.id), pending: charges.filter(r => r.reference === null).map(r => ({ txc: Number(r.txc) })) };
    }).sort((a,b) => b.joinedAt.localeCompare(a.joinedAt));
    const q = data.search.trim().toLowerCase();
    const filtered = all.filter(u => (data.tier === "all" || u.tier === data.tier) && (!q || [u.name,u.email,u.id,u.address ?? ""].some(v => v.toLowerCase().includes(q))));
    const pages = Math.max(1,Math.ceil(filtered.length / 25));
    const page = Math.min(data.page,pages);
    const visible = await Promise.all(filtered.slice((page-1)*25,page*25).map(async ({ pending, ...u }) => {
      const onChain = u.address ? await Promise.race([wallet.addressBalance(u.address), new Promise<null>(resolve => setTimeout(() => resolve(null),8000))]) : null;
      return { ...u, onChain, available: spendableAdminBalance(onChain,pending) };
    }));
    const cards = cardTotals(purchases);
    return { members: visible, matched: filtered.length, page, pages, checkedAt: new Date().toISOString(), lowBalanceTxc: settings.low_balance_txc,
      totals: { members: all.length, homes: homes.length, wallets: wallets.length, active30: all.filter(u => u.active).length,
        free: all.filter(u => u.tier === "free").length, monthly: all.filter(u => u.tier === "monthly").length, yearly: all.filter(u => u.tier === "yearly").length,
        deliveredUsd: cards.deliveredUsd, awaitingUsd: cards.awaitingUsd, chargedUsd: all.reduce((n,u) => n + u.chargedUsd,0),
        emailEnabled: email.filter(e => e.frequency !== "off").length, telegramLinked: telegram.length } };
  });

export const getAdminMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(d => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdminRole(context);
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const results = await Promise.all([
      db.from("homes").select("id,address,occupancy,created_at").eq("user_id",data.userId).order("created_at"),
      db.from("credit_ledger").select("id,kind,txc,usd,feature,notes,created_at").eq("user_id",data.userId).order("created_at",{ascending:false}).limit(50),
      db.from("card_purchases").select("id,usd,txc,status,environment,created_at,paid_out_at").eq("user_id",data.userId).order("created_at",{ascending:false}).limit(50),
      db.from("email_prefs").select("frequency,weekday,hour,timezone,last_sent_at,notify_due,notify_overdue,notify_low_balance").eq("user_id",data.userId).maybeSingle(),
      db.from("telegram_links").select("username,chat_enabled,notify_due,notify_overdue,notify_low_balance").eq("user_id",data.userId).maybeSingle(),
    ]);
    if (results.some(r => r.error)) throw new Error("Member details could not be loaded.");
    return { homes: results[0].data ?? [], ledger: results[1].data ?? [], purchases: results[2].data ?? [], email: results[3].data, telegram: results[4].data };
  });