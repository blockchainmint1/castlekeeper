// Pure billing rules (no server imports) so they can be tested directly.

/**
 * The live price only counts when it is fresh (under 48 hours old) and within
 * half to double the admin-set rate. Anything else — a stale, broken or
 * tampered feed — falls back to the admin rate so payouts can't balloon.
 */
export function liveRateAcceptable(usd: number, settingRate: number, updatedAt?: string, now = Date.now()) {
  if (!(usd > 0) || !Number.isFinite(usd)) return false;
  if (settingRate > 0 && (usd < settingRate * 0.5 || usd > settingRate * 2)) return false;
  if (updatedAt) {
    const at = Date.parse(updatedAt);
    if (Number.isFinite(at) && now - at > 48 * 60 * 60 * 1000) return false;
  }
  return true;
}

/** Sum of unsettled charge rows (charges are stored as negative TXC). */
export function unsettledTotal(rows: Array<{ txc: number | string | null }>) {
  return rows.reduce((a, r) => a + Math.min(0, Number(r.txc) || 0), 0);
}

/** Estimated USD cost of one AI call (USD per 1M tokens, estimates). */
export const PRICE_IN = 1.25;
export const PRICE_OUT = 10;
export function aiCostUsd(inputTokens: number, outputTokens: number) {
  return (Math.max(0, inputTokens) * PRICE_IN + Math.max(0, outputTokens) * PRICE_OUT) / 1_000_000;
}

/** USD price → TXC at the given rate, with markup. */
export function usdToTxc(usd: number, rate: number, markup = 1) {
  if (!(rate > 0)) throw new Error("Invalid TXC rate");
  return (usd * markup) / rate;
}

/** AI stays on until the wallet is more than `graceUsd` below zero. */
export function canUseAi(availableTxc: number, rate: number, graceUsd = 1) {
  return availableTxc > -(rate > 0 ? graceUsd / rate : 0);
}

/** Billing period key for the monthly per-home plan, e.g. "2026-11". */
export function planPeriod(d: Date) {
  return d.toISOString().slice(0, 7);
}

/** Record storage: one-time fee per file, priced to cover ~5 years of storage with markup. */
export const STORAGE_USD_PER_GB = 4;
export function storageCostUsd(bytes: number) {
  return (Math.max(0, bytes) / 1_073_741_824) * STORAGE_USD_PER_GB;
}

/** Membership is active while paid/trialing, or cancelled but still inside the paid period. */
export function membershipActive(s: { status: string; current_period_end: string | null } | null, now = Date.now()) {
  if (!s) return false;
  const end = s.current_period_end ? new Date(s.current_period_end).getTime() : null;
  if (["active", "trialing", "past_due"].includes(s.status)) return end === null || end > now;
  return s.status === "canceled" && end !== null && end > now;
}

/** Plan tiers and their pay-as-you-go rate (share of the full price). */
export type PlanTier = "free" | "monthly" | "yearly";
export const PROPERTY_LIMIT: Record<PlanTier, number | null> = { free: 1, monthly: 3, yearly: null };
export function canAddProperty(tier: PlanTier, count: number) { const limit = PROPERTY_LIMIT[tier]; return limit === null || count < limit; }
export const USAGE_RATE: Record<PlanTier, number> = { free: 1, monthly: 0.35, yearly: 0.15 };
export function planTier(s: { status: string; current_period_end: string | null; price_id: string } | null, now = Date.now()): PlanTier {
  if (!membershipActive(s, now)) return "free";
  return s!.price_id === "member_yearly" ? "yearly" : "monthly";
}
/** Telegram is a member feature (monthly or yearly). */
export const tierHasTelegram = (t: PlanTier) => t !== "free";

/** Membership is paid from the TXC balance: $9 per 30 days, or $99 per 365 days. Cards only ever buy credit packs. */
export type MembershipPlan = "monthly" | "yearly";
export const MEMBERSHIP_USD: Record<MembershipPlan, number> = { monthly: 9, yearly: 99 };
export const MEMBERSHIP_DAYS: Record<MembershipPlan, number> = { monthly: 30, yearly: 365 };
export function membershipTxc(rate: number, plan: MembershipPlan = "monthly") { return usdToTxc(MEMBERSHIP_USD[plan], rate); }
export function canAffordMembership(availableTxc: number, rate: number, plan: MembershipPlan = "monthly") { return availableTxc >= membershipTxc(rate, plan); }
export function nextPeriodEnd(from: Date, plan: MembershipPlan = "monthly") { return new Date(from.getTime() + MEMBERSHIP_DAYS[plan] * 86400_000); }
/** A TXC-paid membership renews once its period is over, unless the member cancelled. */
export function txcRenewalDue(s: { status: string; current_period_end: string | null; cancel_at_period_end: boolean | null }, now = Date.now()) {
  return s.status === "active" && !s.cancel_at_period_end && !!s.current_period_end && new Date(s.current_period_end).getTime() <= now;
}
