// Pure File Fingerprint partner-request signing (FF-PARTNER-1). Web Crypto only, so it runs on workerd.
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const FF_SITE = "castlekeeper";

export async function sha256Hex(s: string) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}
export async function ffSignature(key: string, ts: string, nonce: string, method: string, pathWithQuery: string, signedBody: string) {
  const msg = ["FF-PARTNER-1", FF_SITE, ts, nonce, method.toUpperCase(), pathWithQuery, await sha256Hex(signedBody)].join("\n");
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
export async function ffHeaders(key: string, method: string, pathWithQuery: string, signedBody: string, now = Date.now()) {
  const ts = String(Math.floor(now / 1000));
  const nonce = crypto.randomUUID().replace(/-/g, "");
  return { "X-FF-Site": FF_SITE, "X-FF-Timestamp": ts, "X-FF-Nonce": nonce, "X-FF-Signature": await ffSignature(key, ts, nonce, method, pathWithQuery, signedBody) };
}
/** Names go into public, permanent chain records: never include the street address. */
export function publicHomeName(homeId: string) {
  return `Castle Keeper home ${homeId.slice(0, 8)}`;
}
