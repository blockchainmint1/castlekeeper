import { describe, expect, it } from "vitest";
import { newToken, shareIsLive, TOKEN_RE, transferState } from "@/lib/share-rules";

const now = new Date("2026-11-16T00:00:00Z");
describe("share links", () => {
  it("revoked link stops working", () => expect(shareIsLive({ revoked_at: "2026-11-01T00:00:00Z", expires_at: null }, now)).toBe(false));
  it("expired link stops working", () => expect(shareIsLive({ revoked_at: null, expires_at: "2026-11-15T00:00:00Z" }, now)).toBe(false));
  it("link without expiry works", () => expect(shareIsLive({ revoked_at: null, expires_at: null }, now)).toBe(true));
  it("tokens are unguessable length", () => expect(TOKEN_RE.test(newToken())).toBe(true));
});
describe("transfers", () => {
  it("open until expiry", () => expect(transferState({ accepted_at: null, cancelled_at: null, expires_at: "2026-11-20T00:00:00Z" }, now)).toBe("open"));
  it("expires after the date", () => expect(transferState({ accepted_at: null, cancelled_at: null, expires_at: "2026-11-10T00:00:00Z" }, now)).toBe("expired"));
  it("accepted is final", () => expect(transferState({ accepted_at: "2026-11-12T00:00:00Z", cancelled_at: null, expires_at: "2026-11-10T00:00:00Z" }, now)).toBe("accepted"));
});
