export type PlanSectionId = "daily" | "weekly" | "monthly" | "quarterly" | "half-yearly" | "annual" | "longer" | "other";

export const PLAN_SECTIONS: { id: PlanSectionId; title: string; description: string }[] = [
  { id: "daily", title: "Daily", description: "Everyday upkeep. No daily tasks are scheduled in this plan." },
  { id: "weekly", title: "Weekly", description: "Once-a-week upkeep. No weekly tasks are scheduled in this plan." },
  { id: "monthly", title: "Monthly", description: "Once a month — small recurring checks and habits that help keep the castle running." },
  { id: "quarterly", title: "Quarterly", description: "Every three months — four rounds of upkeep a year, each with its own due date." },
  { id: "half-yearly", title: "Twice a year", description: "Every six months — two rounds of upkeep a year, often ahead of a change in season." },
  { id: "annual", title: "Annually", description: "Once a year — yearly inspections and service visits to put on the calendar." },
  { id: "longer", title: "Every few years", description: "Less frequent jobs. Each task shows its exact interval, so a two-year job stays a two-year job." },
  { id: "other", title: "Other intervals", description: "Jobs with a different rhythm, such as every two months. Each task shows exactly how often it repeats." },
];

/** Presentation only: never changes a task's schedule or professional guidance. */
export function planSectionFor(task: { frequency_months: number }): PlanSectionId {
  if (task.frequency_months === 1) return "monthly";
  if (task.frequency_months === 3) return "quarterly";
  if (task.frequency_months === 6) return "half-yearly";
  if (task.frequency_months === 12) return "annual";
  if (task.frequency_months > 12) return "longer";
  return "other";
}