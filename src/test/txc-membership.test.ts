import { describe, it, expect } from "vitest";
import { membershipTxc, canAffordMembership, nextPeriodEnd, txcRenewalDue } from "@/lib/billing-rules";

describe("monthly membership paid from TXC", () => {
  it("costs $9 worth of TXC at the market rate", () => expect(membershipTxc(0.1)).toBeCloseTo(90));
  it("a $10 pack covers one month", () => expect(canAffordMembership(10 / 0.1, 0.1)).toBe(true));
  it("not enough balance can't start it", () => expect(canAffordMembership(80, 0.1)).toBe(false));
  it("lasts 30 days", () => expect(nextPeriodEnd(new Date("2026-11-16T00:00:00Z")).toISOString()).toBe("2026-12-16T00:00:00.000Z"));
});

describe("yearly membership paid from TXC", () => {
  it("costs $99 worth of TXC at the market rate", () => expect(membershipTxc(0.1, "yearly")).toBeCloseTo(990));
  it("two $50 packs cover one year", () => expect(canAffordMembership(100 / 0.1, 0.1, "yearly")).toBe(true));
  it("a $10 pack alone can't start it", () => expect(canAffordMembership(100, 0.1, "yearly")).toBe(false));
  it("lasts 365 days", () => expect(nextPeriodEnd(new Date("2026-11-16T00:00:00Z"), "yearly").toISOString()).toBe("2027-11-16T00:00:00.000Z"));
  it("renews when the period ends", () => expect(txcRenewalDue({ status: "active", current_period_end: "2026-11-01T00:00:00Z", cancel_at_period_end: false }, Date.parse("2026-11-02"))).toBe(true));
  it("does not renew if cancelled", () => expect(txcRenewalDue({ status: "active", current_period_end: "2026-11-01T00:00:00Z", cancel_at_period_end: true }, Date.parse("2026-11-02"))).toBe(false));
  it("does not renew early", () => expect(txcRenewalDue({ status: "active", current_period_end: "2026-12-01T00:00:00Z", cancel_at_period_end: false }, Date.parse("2026-11-02"))).toBe(false));
});
