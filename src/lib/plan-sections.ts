export type PlanSectionId = "routine" | "seasonal" | "annual" | "professional";

export const PLAN_SECTIONS: { id: PlanSectionId; title: string; description: string }[] = [
  { id: "routine", title: "Little things, regularly", description: "Monthly upkeep and routine checks — the small habits that help keep the castle running." },
  { id: "seasonal", title: "A few times a year", description: "Jobs spaced two to six months apart. Some follow the seasons; each task keeps its own due date." },
  { id: "annual", title: "The occasional bigger check", description: "Less frequent upkeep, from annual checks to jobs several years apart. These belong on the calendar, not all on today's to-do list." },
  { id: "professional", title: "Bring in a professional", description: "Your part is arranging qualified help and keeping the service record. You aren't expected to become the castle's electrician, roofer or pool engineer." },
];

/** Presentation only: never changes a task's schedule or professional guidance. */
export function planSectionFor(task: { diy: boolean; frequency_months: number }): PlanSectionId {
  if (!task.diy) return "professional";
  if (task.frequency_months <= 1) return "routine";
  if (task.frequency_months <= 6) return "seasonal";
  return "annual";
}