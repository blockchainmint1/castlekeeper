import { describe, expect, it } from "vitest";
import { requireAdminRole, adminMembership, spendableAdminBalance, cardTotals } from "@/lib/admin-reporting";

describe("admin reporting permissions", () => {
  it("allows verified administrators", async () => {
    let args: unknown;
    await expect(requireAdminRole({ userId: "owner", supabase: { rpc: async (_fn, a) => { args = a; return { data: true }; } } })).resolves.toBeUndefined();
    expect(args).toEqual({ _user_id: "owner", _role: "admin" });
  });
  it("denies non-administrators", async () => {
    await expect(requireAdminRole({ userId: "member", supabase: { rpc: async () => ({ data: false }) } })).rejects.toThrow("Administrator access required");
  });
  it("denies failed role verification", async () => {
    await expect(requireAdminRole({ userId: "member", supabase: { rpc: async () => ({ data: true, error: new Error("offline") }) } })).rejects.toThrow();
  });
});
describe("admin totals", () => {
  it("deducts unsettled charges without claiming an unavailable balance is zero", () => {
    expect(spendableAdminBalance(10, [{ txc: -3 }, { txc: -2 }])).toBe(5);
    expect(spendableAdminBalance(null, [{ txc: -3 }])).toBeNull();
  });
  it("separates live delivered credit packs from test purchases and outstanding payouts", () => {
    expect(cardTotals([{ environment: "live", status: "paid_out", usd: 25 }, { environment: "sandbox", status: "paid_out", usd: 50 }, { environment: "live", status: "payout_failed", usd: 10 }])).toEqual({ deliveredUsd: 25, awaitingUsd: 10 });
  });
  it("ignores sandbox subscriptions and respects expiration", () => {
    const now = Date.parse("2026-11-16T00:00:00Z");
    const sub = { user_id: "u", price_id: "member_yearly", status: "active", current_period_end: "2027-11-16T00:00:00Z", cancel_at_period_end: false, environment: "txc", created_at: "2026-11-01" };
    expect(adminMembership([sub, { ...sub, environment: "sandbox", price_id: "member_monthly", created_at: "2026-11-16" }], now).tier).toBe("yearly");
    expect(adminMembership([{ ...sub, current_period_end: "2026-11-15T00:00:00Z" }], now).tier).toBe("free");
  });
});