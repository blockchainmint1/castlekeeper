import { describe, expect, it } from "vitest";
import { planSectionFor } from "@/lib/plan-sections";

describe("maintenance plan presentation groups", () => {
  it("groups monthly tasks at exactly one month", () => {
    expect(planSectionFor({ frequency_months: 1 })).toBe("monthly");
  });
  it("groups quarterly tasks at exactly three months", () => {
    expect(planSectionFor({ frequency_months: 3 })).toBe("quarterly");
  });
  it("groups twice yearly tasks at exactly six months", () => {
    expect(planSectionFor({ frequency_months: 6 })).toBe("half-yearly");
  });
  it("groups annual tasks at exactly twelve months", () => {
    expect(planSectionFor({ frequency_months: 12 })).toBe("annual");
  });
  it("preserves other intervals instead of rounding into a named frequency", () => {
    for (const frequency_months of [2, 4, 7, 11]) expect(planSectionFor({ frequency_months })).toBe("other");
  });
  it("keeps multi-year work separate from annual work", () => {
    for (const frequency_months of [24, 36]) expect(planSectionFor({ frequency_months })).toBe("longer");
  });
});