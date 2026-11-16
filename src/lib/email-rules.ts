export type EmailFrequency = "off" | "daily" | "weekly" | "monthly";
export type EmailSchedule = { frequency: EmailFrequency; weekday: number; hour: number; timezone: string; last_sent_at: string | null };

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Local weekday (0=Sun), day of month and hour for an instant in a time zone. */
export function localParts(now: Date, timezone: string) {
  let tz = timezone;
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); } catch { tz = "America/Chicago"; }
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", day: "numeric", hour: "numeric", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  return { weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p["weekday"]!), day: Number(p["day"]), hour: Number(p["hour"]) % 24 };
}

/** Checked hourly: send when the member's local day/hour matches and we haven't sent recently. */
export function emailDigestDue(s: EmailSchedule, now: Date): boolean {
  if (s.frequency === "off") return false;
  const l = localParts(now, s.timezone);
  if (l.hour !== s.hour) return false;
  if (s.frequency === "weekly" && l.weekday !== s.weekday) return false;
  if (s.frequency === "monthly" && l.day !== 1) return false;
  if (s.last_sent_at && now.getTime() - new Date(s.last_sent_at).getTime() < 20 * 3600_000) return false;
  return true;
}
