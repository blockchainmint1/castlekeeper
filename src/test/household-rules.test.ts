import { describe, expect, it } from "vitest";
import { householdInviteLive } from "@/lib/household-rules";
describe("household invitation access", () => {
  const invitation = { expires_at: "2026-12-01T00:00:00Z", revoked_at: null, accepted_at: null };
  const now = Date.parse("2026-11-16T00:00:00Z");
  it("only unclaimed, unrevoked invitations before expiry can grant access", () => {
    expect(householdInviteLive(invitation, now)).toBe(true);
    expect(householdInviteLive({ ...invitation, revoked_at: "2026-11-15" }, now)).toBe(false);
    expect(householdInviteLive({ ...invitation, accepted_at: "2026-11-15" }, now)).toBe(false);
    expect(householdInviteLive(invitation, Date.parse(invitation.expires_at))).toBe(false);
  });
});