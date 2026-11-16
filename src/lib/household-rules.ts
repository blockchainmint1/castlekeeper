export const HOUSEHOLD_INVITE_DAYS = 14;
export function householdInviteLive(invite: { expires_at: string; revoked_at: string | null; accepted_at: string | null }, now = Date.now()) {
  return !invite.revoked_at && !invite.accepted_at && Date.parse(invite.expires_at) > now;
}