import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { publicHomeName } from "./ff-sign";

const FRIENDLY: Record<string, string> = {
  no_fuel: "Your File Fingerprint fuel is empty. Top up in File Fingerprint, then try again.",
  no_account: "Sign in to File Fingerprint once with honest.money, then try again.",
  not_configured: "The File Fingerprint link isn't switched on yet.",
  asset_not_found: "That record book isn't yours in File Fingerprint.",
  too_large: "That file is over File Fingerprint's 25 MB limit.",
  no_wallet: "Link your HME Wallet in File Fingerprint (Settings), then try again.",
  partner_off: "You've switched Castle Keeper off in File Fingerprint. Turn it back on under Settings → Connected apps.",
  daily_limit: "File Fingerprint's daily limit for your account is reached (50 seals / 25 record books a day). Try again tomorrow.",
  in_progress: "That one is still saving in File Fingerprint. Give it a few minutes.",
  fuel_unavailable: "File Fingerprint couldn't check your fuel just now. Try again in a moment.",
  member_blocked: "Your File Fingerprint account is inactive.",
  asset_not_linked: "That record book isn't linked to Castle Keeper yet. Link it again.",
  size_mismatch: "The file doesn't match its recorded size, so nothing was sealed.",
  fingerprint_mismatch: "The file doesn't match its fingerprint, so nothing was sealed.",
};
async function memberId(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("hme_links").select("miner_id").eq("user_id", userId).maybeSingle();
  if (!data?.miner_id) throw new Error("Sign in with honest.money first to seal records in File Fingerprint.");
  return { admin: supabaseAdmin, m: data.miner_id as string };
}
async function friendly<T>(fn: () => Promise<T>): Promise<T> {
  const { FFError } = await import("./ff-partner.server");
  try { return await fn(); } catch (e) { if (e instanceof FFError) throw new Error(FRIENDLY[e.code] ?? e.message); throw e; }
}

/** Create (or link a pasted) File Fingerprint record book for a home the caller owns. */
export const linkFFAsset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ homeId: z.string().uuid(), assetId: z.string().trim().regex(/^[A-Za-z0-9_-]{1,64}$/).optional() }).parse(d))
  .handler(async ({ data, context }) => friendly(async () => {
    const { data: home } = await context.supabase.from("homes").select("id").eq("id", data.homeId).eq("user_id", context.userId).maybeSingle();
    if (!home) throw new Error("Home not found.");
    const { admin, m } = await memberId(context.userId);
    const { ff } = await import("./ff-partner.server");
    if (data.assetId) await ff.getAsset(data.assetId, m); // 404 unless it's this member's
    const a = await ff.createAsset({ hmeMemberId: m, name: publicHomeName(home.id), externalRef: home.id, ...(data.assetId ? { assetId: data.assetId } : {}) });
    await admin.from("homes").update({ ff_asset_id: a.assetId, ff_public_url: a.publicUrl }).eq("id", home.id);
    return { assetId: a.assetId, publicUrl: a.publicUrl };
  }));

/** Send one proof file to File Fingerprint (idempotent on media id). */
export const sealMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ mediaId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => friendly(async () => {
    const { data: media } = await context.supabase.from("log_media").select("id, path, mime, size_bytes, sha256, created_at, log_entries(home_id, title, performed_on)").eq("id", data.mediaId).maybeSingle();
    const entry = media?.log_entries as unknown as { home_id: string; title: string; performed_on: string } | null;
    if (!media || !entry) throw new Error("Proof not found.");
    if (media.size_bytes > 25 * 1024 * 1024) throw new Error(FRIENDLY["too_large"]);
    const { data: home } = await context.supabase.from("homes").select("id, ff_asset_id").eq("id", entry.home_id).eq("user_id", context.userId).maybeSingle();
    if (!home?.ff_asset_id) throw new Error("Link this home to File Fingerprint first.");
    const { admin, m } = await memberId(context.userId);
    const file = await context.supabase.storage.from("maintenance-media").download(media.path);
    if (file.error || !file.data) throw new Error("Couldn't read the stored file.");
    const { ff } = await import("./ff-partner.server");
    const r = await ff.addRecord(home.ff_asset_id, {
      hmeMemberId: m, name: entry.title.slice(0, 200), sha256: media.sha256, size: media.size_bytes,
      externalRef: media.id, takenAt: new Date(media.created_at).toISOString(), note: `Maintenance proof logged ${entry.performed_on} (logged time is Castle Keeper's claim)`,
    }, file.data, media.path.split("/").pop() ?? "proof");
    await admin.from("ff_seals").upsert({ media_id: media.id, user_id: context.userId, home_id: home.id, record_id: r.recordId, status: r.status, cid: r.cid, txid: r.txid, anchored_at: r.anchoredAt, public_url: r.publicUrl, error: null, updated_at: new Date().toISOString() });
    return r;
  }));

/** Refresh chain status for the caller's unsealed records on a home. */
export const refreshSeals = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ homeId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => friendly(async () => {
    const { data: ownedHome } = await context.supabase.from("homes").select("id").eq("id", data.homeId).eq("user_id", context.userId).maybeSingle();
    if (!ownedHome) throw new Error("Only the owner can refresh seals.");
    const { data: rows } = await context.supabase.from("ff_seals").select("media_id, record_id").eq("home_id", data.homeId).neq("status", "stamped");
    if (!rows?.length) return { updated: 0 };
    const { admin, m } = await memberId(context.userId);
    const { ff } = await import("./ff-partner.server");
    let updated = 0;
    for (const row of rows) {
      if (!row.record_id) continue;
      const r = await ff.getRecord(row.record_id, m).catch(() => null);
      if (!r) continue;
      await admin.from("ff_seals").update({ status: r.status, cid: r.cid, txid: r.txid, anchored_at: r.anchoredAt, public_url: r.publicUrl, updated_at: new Date().toISOString() }).eq("media_id", row.media_id).eq("user_id", context.userId);
      updated++;
    }
    return { updated };
  }));
