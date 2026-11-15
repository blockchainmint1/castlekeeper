import { describe, expect, it } from "vitest";
import { aiCostUsd, canUseAi, liveRateAcceptable, planPeriod, unsettledTotal, usdToTxc } from "@/lib/billing-rules";

describe("billing rules", () => {
  it("prices AI at $1.25 per 1M input and $10 per 1M output tokens", () => {
    expect(aiCostUsd(1_000_000, 0)).toBeCloseTo(1.25);
    expect(aiCostUsd(0, 100_000)).toBeCloseTo(1);
  });
  it("converts USD to TXC at the market rate with markup", () => {
    expect(usdToTxc(1, 0.1, 3)).toBeCloseTo(30);
  });
  it("pauses AI once the wallet is more than $1 below zero", () => {
    expect(canUseAi(-9, 0.1)).toBe(true);
    expect(canUseAi(-11, 0.1)).toBe(false);
  });
  it("rejects a live price outside half-to-double the admin rate or older than 48h", () => {
    expect(liveRateAcceptable(0.3, 0.1)).toBe(false);
    expect(liveRateAcceptable(0.12, 0.1, new Date(Date.now() - 49 * 3600_000).toISOString())).toBe(false);
    expect(liveRateAcceptable(0.12, 0.1)).toBe(true);
  });
  it("sums only unsettled charges", () => {
    expect(unsettledTotal([{ txc: -2 }, { txc: -1.5 }, { txc: 4 }])).toBeCloseTo(-3.5);
  });
  it("bills the monthly home plan once per calendar month", () => {
    expect(planPeriod(new Date("2026-11-30T23:00:00Z"))).toBe("2026-11");
  });
});
