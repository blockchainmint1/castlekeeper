import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getTelegramSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: link }, { data: homes }] = await Promise.all([
      context.supabase.from("telegram_links").select("username, default_home_id, notify_due, notify_overdue, notify_low_balance, chat_enabled, linked_at").eq("user_id", context.userId).maybeSingle(),
      context.supabase.from("homes").select("id, address").order("created_at"),
    ]);
    return { link, homes: homes ?? [] };
  });

/** One-time 15-minute link code; the user taps a t.me deep link and the bot binds their chat. */
export const createTelegramLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { BOT_USERNAME } = await import("@/lib/telegram.server");
    const { canUseTelegram } = await import("@/lib/txc-wallet.server");
    if (!(await canUseTelegram(context.userId))) throw new Error("Telegram comes with the Monthly or Yearly membership.");
    const bytes = crypto.getRandomValues(new Uint8Array(18));
    const code = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    await supabaseAdmin.from("telegram_link_codes").delete().eq("user_id", context.userId);
    const { error } = await supabaseAdmin.from("telegram_link_codes").insert({ code, user_id: context.userId, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() });
    if (error) throw new Error(error.message);
    return { url: `https://t.me/${BOT_USERNAME}?start=${code}` };
  });

export const updateTelegramSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    default_home_id: z.string().uuid().nullable().optional(),
    notify_due: z.boolean().optional(), notify_overdue: z.boolean().optional(),
    notify_low_balance: z.boolean().optional(), chat_enabled: z.boolean().optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const patch: { default_home_id?: string | null; notify_due?: boolean; notify_overdue?: boolean; notify_low_balance?: boolean; chat_enabled?: boolean } = {};
    if (data.default_home_id !== undefined) patch.default_home_id = data.default_home_id;
    for (const k of ["notify_due", "notify_overdue", "notify_low_balance", "chat_enabled"] as const) { const v = data[k]; if (v !== undefined) patch[k] = v; }
    const { error } = await context.supabase.from("telegram_links").update(patch).eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const disconnectTelegram = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase.from("telegram_links").delete().eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const EMAIL_DEFAULTS = { frequency: "weekly" as const, weekday: 6, hour: 8, timezone: "America/Chicago", notify_due: true, notify_overdue: true, notify_low_balance: true };

export const getEmailPrefs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.from("email_prefs").select("frequency, weekday, hour, timezone, notify_due, notify_overdue, notify_low_balance").eq("user_id", context.userId).maybeSingle();
    if (data) return data;
    await context.supabase.from("email_prefs").insert({ ...EMAIL_DEFAULTS, user_id: context.userId });
    return EMAIL_DEFAULTS;
  });

export const saveEmailPrefs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    frequency: z.enum(["off", "daily", "weekly", "monthly"]), weekday: z.number().int().min(0).max(6), hour: z.number().int().min(0).max(23),
    timezone: z.string().min(1).max(64), notify_due: z.boolean(), notify_overdue: z.boolean(), notify_low_balance: z.boolean(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("email_prefs").upsert({ ...data, user_id: context.userId, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
