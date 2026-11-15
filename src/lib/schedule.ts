// Pure scheduling rules for the upkeep plan. Tested in src/test/schedule.test.ts.
export function addMonths(date: Date, months: number): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}
export const toISODate = (d: Date) => d.toISOString().slice(0, 10);
export function parseISODate(s: string): Date {
  const [y = 1970, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
/** After a task is done on `doneOn`, it is next due `frequencyMonths` later (minimum 1 month). */
export function nextDueAfter(doneOn: string, frequencyMonths: number): string {
  return toISODate(addMonths(parseISODate(doneOn), Math.max(1, Math.round(frequencyMonths))));
}
export type DueStatus = "overdue" | "due-soon" | "ok";
/** Overdue when the due date has passed; due soon within 14 days. */
export function dueStatus(nextDue: string, today: string): DueStatus {
  const diff = (parseISODate(nextDue).getTime() - parseISODate(today).getTime()) / 86400000;
  if (diff < 0) return "overdue";
  if (diff <= 14) return "due-soon";
  return "ok";
}
/** Warranty compliance: share of warranty-critical tasks that are not overdue (100 when none). */
export function complianceScore(tasks: { next_due: string; warranty_critical: boolean }[], today: string): number {
  const crit = tasks.filter((t) => t.warranty_critical);
  if (crit.length === 0) return 100;
  const ok = crit.filter((t) => dueStatus(t.next_due, today) !== "overdue").length;
  return Math.round((ok / crit.length) * 100);
}
export const frequencyLabel = (m: number) =>
  m === 1 ? "Monthly" : m === 3 ? "Quarterly" : m === 6 ? "Twice a year" : m === 12 ? "Yearly" : m % 12 === 0 ? `Every ${m / 12} years` : `Every ${m} months`;
