// Telegram bot ("Castle Keeper Notify Boy") via the connector gateway. Server-only.
const GATEWAY = "https://connector-gateway.lovable.dev/telegram";
export const BOT_USERNAME = "castlekeeper_notify_bot";

function keys() {
  const lovable = process.env["LOVABLE_API_KEY"];
  const tg = process.env["TELEGRAM_API_KEY"];
  if (!lovable || !tg) throw new Error("Telegram is not configured");
  return { lovable, tg };
}

export async function tg<T = unknown>(method: string, body: Record<string, unknown>): Promise<T> {
  const k = keys();
  const r = await fetch(`${GATEWAY}/${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${k.lovable}`, "X-Connection-Api-Key": k.tg, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`Telegram ${method} failed [${r.status}]: ${text}`);
  const j = JSON.parse(text) as { ok: boolean; result: T; description?: string };
  if (!j.ok) throw new Error(`Telegram ${method}: ${j.description}`);
  return j.result;
}

export function send(chatId: number, text: string) {
  return tg("sendMessage", { chat_id: chatId, text: text.slice(0, 4000) });
}

/** Download a Telegram file (bots can fetch files up to 20 MB). */
export async function downloadFile(fileId: string): Promise<{ bytes: Uint8Array; path: string }> {
  const f = await tg<{ file_path: string; file_size?: number }>("getFile", { file_id: fileId });
  const k = keys();
  const r = await fetch(`${GATEWAY}/file/${f.file_path}`, { headers: { Authorization: `Bearer ${k.lovable}`, "X-Connection-Api-Key": k.tg } });
  if (!r.ok) throw new Error(`Telegram file download failed [${r.status}]`);
  return { bytes: new Uint8Array(await r.arrayBuffer()), path: f.file_path };
}

/** Webhook secret derived from the connection key, so setup and handler agree without another secret. */
export async function webhookSecret() {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`telegram-webhook:${keys().tg}`));
  return btoa(String.fromCharCode(...new Uint8Array(d))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256Hex(bytes: Uint8Array) {
  const d = await crypto.subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function toDataUrl(bytes: Uint8Array, mime: string) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${mime};base64,${btoa(bin)}`;
}
