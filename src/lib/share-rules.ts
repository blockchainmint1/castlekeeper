/** Pure rules for share links and home transfers. */
export const TRANSFER_DAYS = 14;
export const TOKEN_RE = /^[A-Za-z0-9_-]{20,64}$/;

export function newToken(): string {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function shareIsLive(s: { revoked_at: string | null; expires_at: string | null }, now = new Date()): boolean {
  if (s.revoked_at) return false;
  return !s.expires_at || new Date(s.expires_at) > now;
}

export type TransferState = "open" | "accepted" | "cancelled" | "expired";
export function transferState(t: { accepted_at: string | null; cancelled_at: string | null; expires_at: string }, now = new Date()): TransferState {
  if (t.accepted_at) return "accepted";
  if (t.cancelled_at) return "cancelled";
  return new Date(t.expires_at) > now ? "open" : "expired";
}
