import { ffHeaders } from "./ff-sign";
const BASE_PATH = "/api/public/v1/partner";
const ORIGIN = "https://filefingerprint.com";

function b64url(t: string) { let b = ""; for (const x of new TextEncoder().encode(t)) b += String.fromCharCode(x); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
export class FFError extends Error { constructor(public status: number, public code: string, msg: string) { super(msg); } }

function key() {
  const k = process.env["FILE_FINGERPRINT_PARTNER_KEY"];
  if (!k) throw new FFError(503, "not_configured", "File Fingerprint link isn't switched on yet.");
  return k;
}
async function call<T>(method: "GET" | "POST", path: string, opts: { json?: unknown; form?: { meta: string; file: Blob; filename: string } } = {}): Promise<T> {
  const full = BASE_PATH + path;
  let body: BodyInit | null = null; let signed = ""; const h: Record<string, string> = {};
  if (opts.json !== undefined) { signed = JSON.stringify(opts.json); body = signed; h["content-type"] = "application/json"; }
  if (opts.form) { signed = opts.form.meta; h["X-FF-Meta"] = b64url(opts.form.meta); const fd = new FormData(); fd.append("file", opts.form.file, opts.form.filename); body = fd; }
  const res = await fetch(ORIGIN + full, { method, body, headers: { ...h, ...(await ffHeaders(key(), method, full, signed)) } });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) { console.error("FF partner", res.status, data); throw new FFError(res.status, String(data["error"] ?? "error"), String(data["message"] ?? `File Fingerprint error ${res.status}`)); }
  return data as T;
}

export type FFRecord = { recordId: string; status: string; cid: string | null; txid: string | null; anchoredAt: string | null; publicUrl: string | null };
export const ff = {
  createAsset: (b: { hmeMemberId: string; name: string; externalRef: string; assetId?: string }) => call<{ assetId: string; publicUrl: string }>("POST", "/assets", { json: b }),
  getAsset: (assetId: string, m: string) => call<{ assetId: string; linked: boolean; publicUrl: string; externalRef: string | null }>("GET", `/assets/${encodeURIComponent(assetId)}?hmeMemberId=${encodeURIComponent(m)}`),
  addRecord: (assetId: string, meta: Record<string, unknown>, file: Blob, filename: string) => call<FFRecord>("POST", `/assets/${encodeURIComponent(assetId)}/records`, { form: { meta: JSON.stringify(meta), file, filename } }),
  getRecord: (recordId: string, m: string) => call<FFRecord>("GET", `/records/${encodeURIComponent(recordId)}?hmeMemberId=${encodeURIComponent(m)}`),
};
