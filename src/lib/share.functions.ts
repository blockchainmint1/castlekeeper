import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { newToken, shareIsLive, TOKEN_RE, TRANSFER_DAYS, transferState } from "@/lib/share-rules";
import { DOCUMENT_PREFIX } from "@/lib/document-records";

const homeIn = z.object({ homeId: z.string().uuid() });
const tokenIn = z.object({ token: z.string().regex(TOKEN_RE) });

async function assertOwner(sb: any, homeId: string) {
  const { data } = await sb.from("homes").select("id, address").eq("id", homeId).eq("user_id", (await sb.auth.getUser()).data.user?.id).maybeSingle();
  if (!data) throw new Error("Home not found");
  return data as { id: string; address: string };
}

/* ---------- Share links (view-only, for warranty companies) ---------- */

export const listShares = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(homeIn)
  .handler(async ({ data, context }) => {
    const [{ data: shares }, { data: transfers }] = await Promise.all([
      context.supabase.from("home_shares").select("*").eq("home_id", data.homeId).order("created_at", { ascending: false }),
      context.supabase.from("home_transfers").select("*").eq("home_id", data.homeId).order("created_at", { ascending: false }),
    ]);
    return { shares: shares ?? [], transfers: transfers ?? [] };
  });

export const createShare = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(homeIn.extend({ label: z.string().trim().max(80).optional(), days: z.number().int().min(0).max(3650).optional() }))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.homeId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const token = newToken();
    const expires_at = data.days ? new Date(Date.now() + data.days * 86400_000).toISOString() : null;
    const { error } = await supabaseAdmin.from("home_shares").insert({ home_id: data.homeId, user_id: context.userId, token, label: data.label || null, expires_at });
    if (error) throw new Error(error.message);
    return { token };
  });

export const revokeShare = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("home_shares").update({ revoked_at: new Date().toISOString() }).eq("id", data.id).eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Public: anyone holding a live link sees the read-only record. Only data the owner chose to share. */
export const getSharedRecord = createServerFn({ method: "GET" }).inputValidator(tokenIn)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: share } = await supabaseAdmin.from("home_shares").select("home_id, label, expires_at, revoked_at, created_at").eq("token", data.token).maybeSingle();
    if (!share || !shareIsLive(share)) return null;
    const hid = share.home_id;
    const [h, items, tasks, entries, seals] = await Promise.all([
      supabaseAdmin.from("homes").select("address, created_at, ff_public_url").eq("id", hid).single(),
      supabaseAdmin.from("home_items").select("category, name, brand, model, serial, manufactured").eq("home_id", hid).eq("included", true).order("category"),
      supabaseAdmin.from("tasks").select("title, item_name, frequency_months, warranty_critical, next_due, last_done").eq("home_id", hid).order("next_due"),
      supabaseAdmin.from("log_entries").select("id, title, notes, performed_by, performed_on, created_at, log_media(id, path, mime, size_bytes, sha256, created_at)").eq("home_id", hid).not("title", "like", `${DOCUMENT_PREFIX}%`).order("performed_on", { ascending: false }).limit(300),
      supabaseAdmin.from("ff_seals").select("media_id, status, txid, public_url, anchored_at").eq("home_id", hid),
    ]);
    if (!h.data) return null;
    const sealBy = new Map((seals.data ?? []).map((s) => [s.media_id, s]));
    const allMedia = (entries.data ?? []).flatMap((e) => e.log_media);
    const paths = allMedia.map((m) => m.path);
    const signed = paths.length ? (await supabaseAdmin.storage.from("maintenance-media").createSignedUrls(paths, 3600)).data ?? [] : [];
    const urlBy = new Map(signed.map((s) => [s.path, s.signedUrl]));
    return {
      label: share.label, sharedAt: share.created_at, expiresAt: share.expires_at,
      home: { address: h.data.address, since: h.data.created_at, ffUrl: h.data.ff_public_url },
      items: items.data ?? [], tasks: tasks.data ?? [],
      entries: (entries.data ?? []).map((e) => ({
        id: e.id, title: e.title, notes: e.notes, performed_by: e.performed_by, performed_on: e.performed_on, logged_at: e.created_at,
        media: e.log_media.map((m) => ({ id: m.id, mime: m.mime, size: m.size_bytes, sha256: m.sha256, url: urlBy.get(m.path) ?? null, seal: sealBy.get(m.id) ?? null })),
      })),
    };
  });

/** Owner-or-new-owner view URLs for proof files (works after a sale, when files sit in the seller's folder). */
export const signMedia = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ mediaId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: m } = await context.supabase.from("log_media").select("path").eq("id", data.mediaId).maybeSingle();
    if (!m) return { url: null };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const r = await supabaseAdmin.storage.from("maintenance-media").createSignedUrl(m.path, 3600);
    return { url: r.data?.signedUrl ?? null };
  });

/* ---------- Transfers (selling the home) ---------- */

export const createTransfer = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(homeIn)
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.homeId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    await supabaseAdmin.from("home_transfers").update({ cancelled_at: now }).eq("home_id", data.homeId).is("accepted_at", null).is("cancelled_at", null);
    const token = newToken();
    const { error } = await supabaseAdmin.from("home_transfers").insert({ home_id: data.homeId, from_user: context.userId, token, expires_at: new Date(Date.now() + TRANSFER_DAYS * 86400_000).toISOString() });
    if (error) throw new Error(error.message);
    return { token };
  });

export const cancelTransfer = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("home_transfers").update({ cancelled_at: new Date().toISOString() }).eq("id", data.id).eq("from_user", context.userId).is("accepted_at", null);
    return { ok: true };
  });

/** Public preview so the buyer knows what they're accepting. */
export const getTransfer = createServerFn({ method: "GET" }).inputValidator(tokenIn)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: t } = await supabaseAdmin.from("home_transfers").select("home_id, expires_at, accepted_at, cancelled_at").eq("token", data.token).maybeSingle();
    if (!t) return null;
    const [{ data: h }, { count }] = await Promise.all([
      supabaseAdmin.from("homes").select("address").eq("id", t.home_id).single(),
      supabaseAdmin.from("log_entries").select("id", { count: "exact", head: true }).eq("home_id", t.home_id),
    ]);
    return { state: transferState(t), address: h?.address ?? "", records: count ?? 0, expiresAt: t.expires_at };
  });

export const acceptTransfer = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(tokenIn)
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: t } = await supabaseAdmin.from("home_transfers").select("*").eq("token", data.token).maybeSingle();
    if (!t || transferState(t) !== "open") return { ok: false as const, error: "This hand-over link has expired or was already used." };
    if (t.from_user === context.userId) return { ok: false as const, error: "You already own this castle — send the link to the buyer." };
    const { data: allowance, error: allowanceError } = await context.supabase.rpc("my_property_allowance");
    const quota = allowance?.[0];
    if (allowanceError || !quota) throw new Error("Couldn't check your property allowance.");
    if (quota.property_limit !== null && quota.property_count >= quota.property_limit) return { ok: false as const, error: "Your property allowance is full. Upgrade your plan before accepting this home." };
    const now = new Date().toISOString();
    // Claim first so the link can only be used once.
    const { data: claimed } = await supabaseAdmin.from("home_transfers").update({ accepted_by: context.userId, accepted_at: now }).eq("id", t.id).is("accepted_at", null).is("cancelled_at", null).select("id");
    if (!claimed?.length) return { ok: false as const, error: "This hand-over link was already used." };
    const hid = t.home_id;
    // Move the home first: the quota trigger can reject concurrent over-limit transfers.
    // Roll back the link claim on rejection before any seller records are changed.
    const { error: moveError } = await supabaseAdmin.from("homes").update({ user_id: context.userId, occupancy: "own", lease: null, lease_path: null }).eq("id", hid);
    if (moveError) {
      await supabaseAdmin.from("home_transfers").update({ accepted_by: null, accepted_at: null }).eq("id", t.id).eq("accepted_by", context.userId).eq("accepted_at", now);
      throw new Error(moveError.message);
    }
    // Seller's private items don't travel: AI chat, lease, lease-only duties, share links.
    await supabaseAdmin.from("helper_messages").delete().eq("home_id", hid);
    await supabaseAdmin.from("tasks").delete().eq("home_id", hid).eq("lease_required", true);
    await supabaseAdmin.from("home_shares").update({ revoked_at: now }).eq("home_id", hid).is("revoked_at", null);
    await supabaseAdmin.from("telegram_links").update({ default_home_id: null }).eq("default_home_id", hid);
    await supabaseAdmin.from("tasks").update({ user_id: context.userId }).eq("home_id", hid);
    await supabaseAdmin.from("home_items").update({ user_id: context.userId }).eq("home_id", hid);
    // Maintenance records (log_entries/log_media) stay untouched — append-only, still credited to who logged them.
    return { ok: true as const, homeId: hid };
  });
