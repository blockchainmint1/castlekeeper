export function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + Math.max(0, Math.min(730, Math.round(days))));
  return d.toISOString().slice(0, 10);
}
export const todayISO = () => new Date().toISOString().slice(0, 10);
