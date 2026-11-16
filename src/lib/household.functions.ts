import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { newToken, TOKEN_RE } from "@/lib/share-rules";
import { HOUSEHOLD_INVITE_DAYS } from "@/lib/household-rules";
const homeIn = z.object({ homeId: z.string().uuid() });

export const getHousehold = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(homeIn)
  .handler(async ({ data, context }) => {
    const { data: home } = await context.supabase.from("homes").select("user_id").eq("id", data.homeId).single();
    if (!home) throw new Error("Home not available.");
    const { data: members, error } = await context.supabase.from("home_members").select("user_id,label").eq("home_id", data.homeId);
    if (error) throw new Error("Couldn't read the household.");
    const owner = home.user_id === context.userId;
    const { data: invites } = owner ? await context.supabase.from("household_invites").select("id,label,expires_at,accepted_at,revoked_at").eq("home_id", data.homeId) : { data: [] };
    return { owner, userId: context.userId, people: [{ user_id: home.user_id, label: "Owner" }, ...(members ?? [])], invites: invites ?? [] };
  });
export const createHouseholdInvite = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(homeIn.extend({ label: z.string().trim().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { data: home } = await context.supabase.from("homes").select("id").eq("id", data.homeId).eq("user_id", context.userId).single();
    if (!home) throw new Error("Only the owner can invite household members.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const token = newToken();
    const { error } = await supabaseAdmin.from("household_invites").insert({ home_id: data.homeId, owner_id: context.userId, label: data.label, token, expires_at: new Date(Date.now() + HOUSEHOLD_INVITE_DAYS * 86400_000).toISOString() });
    if (error) throw new Error("Couldn't create an invitation.");
    return { token };
  });
export const acceptHouseholdInvite = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ token: z.string().regex(TOKEN_RE) }))
  .handler(async ({ data, context }) => {
    const { data: homeId, error } = await context.supabase.rpc("accept_household_invite", { _token: data.token });
    if (error) throw new Error(error.message);
    return { homeId };
  });
export const removeHouseholdAccess = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(homeIn.extend({ userId: z.string().uuid().optional(), inviteId: z.string().uuid().optional() }))
  .handler(async ({ data, context }) => {
    const { data: home } = await context.supabase.from("homes").select("id").eq("id", data.homeId).eq("user_id", context.userId).single();
    if (!home) throw new Error("Only the owner can remove access.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.userId) {
      const { error } = await supabaseAdmin.from("home_members").delete().eq("home_id", data.homeId).eq("user_id", data.userId);
      if (error) throw new Error("Couldn't remove access.");
      await supabaseAdmin.from("tasks").update({ assigned_to: null }).eq("home_id", data.homeId).eq("assigned_to", data.userId);
    }
    if (data.inviteId) {
      const { error } = await supabaseAdmin.from("household_invites").update({ revoked_at: new Date().toISOString() }).eq("home_id", data.homeId).eq("id", data.inviteId);
      if (error) throw new Error("Couldn't cancel the invitation.");
    }
    return { ok: true };
  });