import { describe, it, expect } from "vitest";
import { PROPERTY_LIMIT, canAddProperty } from "@/lib/billing-rules";
describe("property limits", () => {
  it("Free allows exactly 1 property", () => { expect(PROPERTY_LIMIT.free).toBe(1); expect(canAddProperty("free", 0)).toBe(true); expect(canAddProperty("free", 1)).toBe(false); });
  it("Monthly allows up to 3 properties", () => { expect(PROPERTY_LIMIT.monthly).toBe(3); expect(canAddProperty("monthly", 2)).toBe(true); expect(canAddProperty("monthly", 3)).toBe(false); });
  it("Annual allows unlimited properties", () => { expect(PROPERTY_LIMIT.yearly).toBeNull(); expect(canAddProperty("yearly", 1000000)).toBe(true); });
});