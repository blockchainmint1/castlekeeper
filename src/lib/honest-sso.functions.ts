import { createServerFn } from "@tanstack/react-start";

type Ticket = { email?: string; nonce?: string; exp?: number; iss?: string; site?: string; minerId?: string };
const fail = (error: string) => ({ ok: false as const, error });

/**
 * Verifies an honest.money (HME) SSO ticket — b64url(payload).hexHmacSha256 signed with
 * our per-site HME_ECOSYSTEM key — then returns a one-time login token for that member.
 * Same handshake as File Fingerprint, so one HME account works across the ecosystem.
 */
export const redeemHonestTicket = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => {
    const token = String(d?.token ?? "");
    if (token.length < 10 || token.length > 4000) throw new Error("Bad ticket");
    return { token };
  })
  .handler(async ({ data }) => {
    const secret = process.env["HME_ECOSYSTEM"];
    const site = process.env["HME_SITE_CODE"];
    if (!secret || !site) return fail("honest.money sign-in isn't switched on yet.");
    const [enc, sig] = data.token.split(".");
    if (!enc || !sig || !/^[0-9a-f]{64}$/i.test(sig)) return fail("That sign-in link is broken.");
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const sigBytes = new Uint8Array(sig.match(/../g)!.map((h) => parseInt(h, 16)));
    if (!(await crypto.subtle.verify("HMAC", key, sigBytes, new TextEncoder().encode(enc)))) return fail("That sign-in link isn't genuine.");
    let p: Ticket;
    try {
      const b64 = enc.replace(/-/g, "+").replace(/_/g, "/");
      p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64 + "===".slice((b64.length + 3) % 4)), (c) => c.charCodeAt(0))));
    } catch { return fail("That sign-in link is broken."); }
    if (p.iss !== "honest.money" || !p.nonce || !p.exp || p.exp < Date.now() / 1000) return fail("That sign-in link has expired. Please try again.");
    if (p.site && p.site !== site) return fail("That sign-in link was meant for a different site.");
    if (!p.email) return fail("Your honest.money account has no email address.");
    const email = p.email.toLowerCase();
    const minerId = typeof p.minerId === "string" && /^[0-9a-f-]{36}$/i.test(p.minerId) ? p.minerId.toLowerCase() : null;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: nErr } = await supabaseAdmin.from("sso_nonces").insert({ nonce: p.nonce });
    if (nErr) return fail("That sign-in link was already used. Please try again.");

    // Permanent HME member id wins over email, so email changes on honest.money don't split accounts.
    let loginEmail = email;
    let linkedUser: string | null = null;
    if (minerId) {
      const { data: hit } = await supabaseAdmin.from("hme_links").select("user_id").eq("miner_id", minerId).maybeSingle();
      if (hit) {
        linkedUser = hit.user_id;
        const { data: u } = await supabaseAdmin.auth.admin.getUserById(hit.user_id);
        if (u?.user && (u.user.email ?? "").toLowerCase() !== email) {
          const { error } = await supabaseAdmin.auth.admin.updateUserById(hit.user_id, { email, email_confirm: true });
          if (error) loginEmail = u.user.email ?? email;
        }
      }
    }
    let link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: loginEmail });
    if (link.error || !link.data?.properties?.hashed_token) {
      await supabaseAdmin.auth.admin.createUser({ email, email_confirm: true });
      link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
      if (link.error || !link.data?.properties?.hashed_token) return fail("Sign-in failed. Please try again.");
    }
    const uid = link.data.user?.id;
    if (uid && minerId && !linkedUser) {
      const { data: mine } = await supabaseAdmin.from("hme_links").select("miner_id").eq("user_id", uid).maybeSingle();
      if (mine && mine.miner_id !== minerId) return fail("This email is already tied to a different honest.money member.");
      if (!mine) await supabaseAdmin.from("hme_links").insert({ user_id: uid, miner_id: minerId });
    }
    return { ok: true as const, tokenHash: link.data.properties.hashed_token, vtype: link.data.properties.verification_type };
  });
