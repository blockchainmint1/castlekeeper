import { describe, it, expect } from "vitest";
import { storageCostUsd, membershipActive } from "@/lib/billing-rules";

describe("storage fee", () => {
  it("charges $4 per GB once", () => { expect(storageCostUsd(1_073_741_824)).toBeCloseTo(4); });
  it("a 3 MB photo is about 1 cent", () => { expect(storageCostUsd(3 * 1024 * 1024)).toBeCloseTo(0.0117, 3); });
});
describe("membership access", () => {
  const future = new Date(Date.now() + 86400_000).toISOString();
  const past = new Date(Date.now() - 86400_000).toISOString();
  it("active sub has access", () => { expect(membershipActive({ status: "active", current_period_end: future })).toBe(true); });
  it("cancelled keeps access until period end", () => { expect(membershipActive({ status: "canceled", current_period_end: future })).toBe(true); });
  it("cancelled loses access after period end", () => { expect(membershipActive({ status: "canceled", current_period_end: past })).toBe(false); });
  it("no sub = free", () => { expect(membershipActive(null)).toBe(false); });
});
