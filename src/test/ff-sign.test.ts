import { describe, it, expect } from "vitest";
import { createHmac, createHash } from "node:crypto";
import { ffSignature, sha256Hex, publicHomeName } from "@/lib/ff-sign";

describe("File Fingerprint signing", () => {
  it("empty body hash matches FF's documented value", async () => {
    expect(await sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  it("signs the exact FF-PARTNER-1 string", async () => {
    const body = '{"a":1}';
    const msg = ["FF-PARTNER-1", "castlekeeper", "1700000000", "abc123abc123abc123", "POST", "/api/public/v1/partner/assets", createHash("sha256").update(body).digest("hex")].join("\n");
    const want = createHmac("sha256", "k3y").update(msg).digest("hex");
    expect(await ffSignature("k3y", "1700000000", "abc123abc123abc123", "post", "/api/public/v1/partner/assets", body)).toBe(want);
  });
  it("public chain name never contains the address", () => {
    expect(publicHomeName("f24532fb-4e3e-4d2b-9803-8bc53c99fa78")).toBe("Castle Keeper home f24532fb");
  });
});
