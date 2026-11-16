import { describe, expect, it } from "vitest";
import { planTier, tierHasTelegram, USAGE_RATE } from "@/lib/billing-rules";

const future = "2099-01-01T00:00:00Z";
describe("plan tiers", () => {
  it("free pays full price", () => expect(USAGE_RATE[planTier(null)]).toBe(1));
  it("monthly pays 35%", () => expect(USAGE_RATE[planTier({ status: "active", current_period_end: future, price_id: "member_monthly" })]).toBe(0.35));
  it("yearly pays 15%", () => expect(USAGE_RATE[planTier({ status: "active", current_period_end: future, price_id: "member_yearly" })]).toBe(0.15));
  it("lapsed membership is free", () => expect(planTier({ status: "canceled", current_period_end: "2000-01-01T00:00:00Z", price_id: "member_yearly" })).toBe("free"));
  it("telegram needs a membership", () => { expect(tierHasTelegram("free")).toBe(false); expect(tierHasTelegram("monthly")).toBe(true); });
});
