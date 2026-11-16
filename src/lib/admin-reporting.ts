import { planTier, unsettledTotal } from "@/lib/billing-rules";

export async function requireAdminRole(context: { userId: string; supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null; error?: unknown }> } }) {
  const result = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (result.error || result.data !== true) throw new Error("Administrator access required.");
}

export type AdminSubscription = { user_id: string; price_id: string; status: string; current_period_end: string | null; cancel_at_period_end: boolean | null; environment: string; created_at: string | null };
export function adminMembership(rows: AdminSubscription[], now = Date.now()) {
  const eligible = rows.filter(s => s.environment !== "sandbox").sort((a,b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  const sub = eligible[0] ?? null;
  return { tier: planTier(sub, now), sub };
}

export function spendableAdminBalance(onChain: number | null, pending: { txc: number | string | null }[]) {
  return onChain === null ? null : onChain + unsettledTotal(pending);
}

export function cardTotals(rows: { environment: string; status: string; usd: number | string }[]) {
  const live = rows.filter(r => r.environment === "live");
  return {
    deliveredUsd: live.filter(r => r.status === "paid_out").reduce((n,r) => n + Number(r.usd), 0),
    awaitingUsd: live.filter(r => ["pending", "payout_failed"].includes(r.status)).reduce((n,r) => n + Number(r.usd), 0),
  };
}