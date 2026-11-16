import { describe, expect, it } from "vitest";
import { planSectionFor } from "@/lib/plan-sections";

describe("maintenance plan presentation groups", () => {
  it("keeps every professional task in the professional section regardless of cadence", () => {
    for (const frequency_months of [1, 3, 6, 12, 24]) {
      expect(planSectionFor({ diy: false, frequency_months })).toBe("professional");
    }
  });
  it("groups monthly DIY work as routine", () => {
    expect(planSectionFor({ diy: true, frequency_months: 1 })).toBe("routine");
  });
  it("groups two through six month DIY work as seasonal", () => {
    for (const frequency_months of [2, 3, 6]) expect(planSectionFor({ diy: true, frequency_months })).toBe("seasonal");
  });
  it("groups longer DIY intervals separately", () => {
    for (const frequency_months of [7, 12, 24]) expect(planSectionFor({ diy: true, frequency_months })).toBe("annual");
  });
});