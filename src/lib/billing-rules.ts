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
