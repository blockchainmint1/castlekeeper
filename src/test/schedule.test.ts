import { describe, expect, it } from "vitest";
import { complianceScore, dueStatus, nextDueAfter } from "@/lib/schedule";

describe("upkeep schedule rules", () => {
  it("a quarterly task done Nov 15 is next due Feb 15", () => {
    expect(nextDueAfter("2026-11-15", 3)).toBe("2027-02-15");
  });
  it("month-end dates clamp (Jan 31 + 1 month = Feb 28)", () => {
    expect(nextDueAfter("2027-01-31", 1)).toBe("2027-02-28");
  });
  it("a task past its due date is overdue", () => {
    expect(dueStatus("2026-11-14", "2026-11-15")).toBe("overdue");
  });
  it("a task due within 14 days is due soon, 15 days is ok", () => {
    expect(dueStatus("2026-11-29", "2026-11-15")).toBe("due-soon");
    expect(dueStatus("2026-11-30", "2026-11-15")).toBe("ok");
  });
  it("compliance counts only warranty-critical tasks", () => {
    const tasks = [
      { next_due: "2026-11-01", warranty_critical: true },
      { next_due: "2026-12-30", warranty_critical: true },
      { next_due: "2026-01-01", warranty_critical: false },
    ];
    expect(complianceScore(tasks, "2026-11-15")).toBe(50);
  });
});
