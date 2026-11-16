import { describe, expect, it } from "vitest";
import { assertPlanAccess } from "@/lib/plan-access";

describe("confidential business plan", () => {
  it("admits verified administrators", () => {
    expect(() => assertPlanAccess(true)).not.toThrow();
  });
  it("denies non-administrators and missing role results", () => {
    for (const value of [false, null, undefined]) {
      expect(() => assertPlanAccess(value)).toThrow("reserved for Castle Keeper administrators");
    }
  });
});