import { describe, it, expect } from "vitest";
import { emailDigestDue, type EmailSchedule } from "@/lib/email-rules";

const base: EmailSchedule = { frequency: "weekly", weekday: 6, hour: 8, timezone: "America/Chicago", last_sent_at: null };
// Sat Nov 21 2026 08:30 Chicago = 14:30 UTC
const satMorning = new Date("2026-11-21T14:30:00Z");

describe("email digest schedule", () => {
  it("weekly Saturday 8am sends on Saturday at 8am local", () => expect(emailDigestDue(base, satMorning)).toBe(true));
  it("weekly does not send on Friday", () => expect(emailDigestDue(base, new Date("2026-11-20T14:30:00Z"))).toBe(false));
  it("does not send at the wrong hour", () => expect(emailDigestDue(base, new Date("2026-11-21T16:30:00Z"))).toBe(false));
  it("off never sends", () => expect(emailDigestDue({ ...base, frequency: "off" }, satMorning)).toBe(false));
  it("does not send twice within 20 hours", () => expect(emailDigestDue({ ...base, last_sent_at: "2026-11-21T14:05:00Z" }, satMorning)).toBe(false));
  it("monthly sends only on the 1st", () => {
    expect(emailDigestDue({ ...base, frequency: "monthly" }, satMorning)).toBe(false);
    expect(emailDigestDue({ ...base, frequency: "monthly" }, new Date("2026-12-01T14:30:00Z"))).toBe(true);
  });
  it("daily sends any day at the chosen hour", () => expect(emailDigestDue({ ...base, frequency: "daily" }, new Date("2026-11-18T14:30:00Z"))).toBe(true));
});
