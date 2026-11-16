import { send, downloadFile, sha256Hex, toDataUrl } from "@/lib/telegram.server";
import { DISCLAIMER_SHORT, parseCommand } from "@/lib/telegram-rules";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Msg = any;

const HELP = `At your service. Here's what I can do:

• Just type a question — I'll answer about your castle.
• Send a photo — I'll have a look and tell you what I see.
• Send a photo or video with the caption "/log what you did" — I'll save it as permanent maintenance proof.
• /log Changed the HVAC filter — logs a job without a photo.
• /due — what's coming up or overdue.
• /home — switch which home we're talking about.
• /stop — disconnect this chat.

${DISCLAIMER_SHORT}`;

async function db() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

export async function handleUpdate(update: any) {
  const sb = await db();
  const { error: dup } = await sb.from("telegram_updates").insert({ update_id: update.update_id });
  if (dup) return; // already handled (Telegram retries)
  const msg: Msg = update.message;
  if (!msg?.chat?.id || msg.chat.type !== "private") return;
  const chatId: number = msg.chat.id;
  const text: string = (msg.text ?? msg.caption ?? "").trim();
  const cmd = parseCommand(text);

  if (cmd.name === "start" && cmd.arg) return linkChat(chatId, cmd.arg, msg.from?.username ?? null);

  const { data: link } = await sb.from("telegram_links").select("*").eq("chat_id", chatId).maybeSingle();
  if (!link) {
    await send(chatId, "I don't believe we've been introduced. Open Castle Keeper → Settings → Connect Telegram, and tap the link it gives you.");
    return;
  }
  try {
    if (cmd.name === "start" || cmd.name === "help") return void (await send(chatId, HELP));
    if (cmd.name === "stop") {
      await sb.from("telegram_links").delete().eq("user_id", link.user_id);
      return void (await send(chatId, "Disconnected. The castle will have to shout for itself now."));
    }
    const { canUseTelegram } = await import("@/lib/txc-wallet.server");
    if (!(await canUseTelegram(link.user_id))) return void (await send(chatId, "Telegram is a members' privilege, I'm afraid. Pick the Monthly or Yearly plan in Castle Keeper → Wallet and I'll be all yours again."));
    const { data: homes } = await sb.from("homes").select("id, address").eq("user_id", link.user_id).order("created_at");
    if (!homes?.length) return void (await send(chatId, "You haven't claimed a castle yet. Add your home in the app first."));
    if (cmd.name === "home") {
      const n = Number(cmd.arg);
      if (n >= 1 && n <= homes.length) {
        await sb.from("telegram_links").update({ default_home_id: homes[n - 1]!.id }).eq("user_id", link.user_id);
        return void (await send(chatId, `Very good. We're now discussing ${homes[n - 1]!.address}.`));
      }
      return void (await send(chatId, `Which castle? Reply /home and the number:\n${homes.map((h, i) => `${i + 1}. ${h.address}`).join("\n")}`));
    }
    const home = homes.find((h) => h.id === link.default_home_id) ?? homes[0]!;
    if (cmd.name === "due") return void (await send(chatId, await dueSummary(link.user_id, home.id, home.address)));
    if (cmd.name === "log") return void (await logFromTelegram(chatId, link.user_id, home.id, cmd.arg, msg));
    if (!link.chat_enabled) return void (await send(chatId, "AI chat is switched off in your settings. You can still /log jobs and get reminders."));

    let imageDataUrl: string | undefined;
    if (msg.photo?.length) {
      const big = msg.photo[msg.photo.length - 1];
      const f = await downloadFile(big.file_id);
      imageDataUrl = toDataUrl(f.bytes, "image/jpeg");
    } else if (msg.video || msg.document) {
      return void (await send(chatId, 'I can\'t watch videos, I\'m afraid — but I can keep one as proof. Resend it with the caption "/log what you did".'));
    }
    if (!text && !imageDataUrl) return;
    await (await import("@/lib/txc-wallet.server")).assertCanUseAi(link.user_id);
    await tgTyping(chatId);
    const { runHelper } = await import("@/lib/helper.server");
    const answer = await runHelper(sb, link.user_id, home.id, text || "What do you make of this?", { imageDataUrl });
    await send(chatId, answer);
  } catch (e) {
    console.error("telegram handler", e);
    const m = e instanceof Error ? e.message : "";
    await send(chatId, /credit|coffers|balance/i.test(m) ? m : "Something went awry on my end. Do try again in a moment.");
  }
}

async function tgTyping(chatId: number) {
  const { tg } = await import("@/lib/telegram.server");
  await tg("sendChatAction", { chat_id: chatId, action: "typing" }).catch(() => {});
}

async function linkChat(chatId: number, code: string, username: string | null) {
  const sb = await db();
  const { data: c } = await sb.from("telegram_link_codes").select("user_id, expires_at").eq("code", code).maybeSingle();
  if (!c || new Date(c.expires_at).getTime() < Date.now()) {
    return void (await send(chatId, "That link has expired. Make a fresh one in Castle Keeper → Settings."));
  }
  await sb.from("telegram_link_codes").delete().eq("code", code);
  await sb.from("telegram_links").delete().eq("chat_id", chatId);
  const { error } = await sb.from("telegram_links").upsert({ user_id: c.user_id, chat_id: chatId, username, linked_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw error;
  await send(chatId, `Splendid — this chat is now connected to your castle.\n\n${HELP}`);
}

async function dueSummary(userId: string, homeId: string, address: string) {
  const sb = await db();
  const soon = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
  const { data: tasks } = await sb.from("tasks").select("title, next_due").eq("home_id", homeId).eq("user_id", userId).lte("next_due", soon).order("next_due").limit(15);
  if (!tasks?.length) return `Nothing due at ${address} in the next 30 days. Suspiciously tidy.`;
  const today = new Date().toISOString().slice(0, 10);
  return `Coming up at ${address}:\n${tasks.map((t) => `${t.next_due! < today ? "⚠️ OVERDUE" : "•"} ${t.title} — ${t.next_due}`).join("\n")}`;
}

async function logFromTelegram(chatId: number, userId: string, homeId: string, title: string, msg: Msg) {
  if (!title) return void (await send(chatId, 'Tell me what was done, e.g. "/log Flushed the water heater".'));
  const sb = await db();
  const today = new Date().toISOString().slice(0, 10);
  const { data: entry, error } = await sb.from("log_entries").insert({ home_id: homeId, title: title.slice(0, 200), performed_on: today, user_id: userId, notes: "Logged via Telegram" }).select("id").single();
  if (error) throw error;
  const file = msg.photo?.length ? { id: msg.photo[msg.photo.length - 1].file_id, mime: "image/jpeg", name: "photo.jpg" }
    : msg.video ? { id: msg.video.file_id, mime: msg.video.mime_type ?? "video/mp4", name: msg.video.file_name ?? "video.mp4" }
    : msg.document ? { id: msg.document.file_id, mime: msg.document.mime_type ?? "application/octet-stream", name: msg.document.file_name ?? "file" } : null;
  let note = "";
  if (file) {
    try {
      const f = await downloadFile(file.id);
      const sha = await sha256Hex(f.bytes);
      const path = `${userId}/${entry.id}/${sha.slice(0, 16)}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80)}`;
      const up = await sb.storage.from("maintenance-media").upload(path, f.bytes, { contentType: file.mime });
      if (up.error) throw up.error;
      const { data: m, error: me } = await sb.from("log_media").insert({ entry_id: entry.id, path, mime: file.mime, size_bytes: f.bytes.length, sha256: sha, user_id: userId }).select("id").single();
      if (me) throw me;
      await (await import("@/lib/txc-wallet.server")).chargeStorage(userId, m.id, homeId, f.bytes.length);
      note = `\nFingerprint: ${sha.slice(0, 12)}…`;
    } catch (e) {
      console.error("telegram media", e);
      note = "\n(The job is logged, but I couldn't save the file — Telegram only lets me fetch files up to 20 MB. Add it from the app instead.)";
    }
  }
  // Mark a matching scheduled task as done.
  const { data: task } = await sb.from("tasks").select("id, frequency_months").eq("home_id", homeId).ilike("title", `%${title.slice(0, 40)}%`).limit(1).maybeSingle();
  if (task) {
    const { nextDueAfter } = await import("@/lib/schedule");
    await sb.from("tasks").update({ last_done: today, next_due: nextDueAfter(today, task.frequency_months) }).eq("id", task.id);
  }
  await send(chatId, `Logged: "${title}" — permanent record, can't be edited or deleted.${note}`);
}

/** Daily reminders: due within 7 days, overdue, low balance. Each notice is sent once. */
export async function sendReminders() {
  const sb = await db();
  const { data: links } = await sb.from("telegram_links").select("*");
  const today = new Date().toISOString().slice(0, 10);
  const week = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
  let sent = 0;
  const { canUseTelegram } = await import("@/lib/txc-wallet.server");
  for (const l of links ?? []) {
    try {
      if (!(await canUseTelegram(l.user_id))) continue;
      const lines: string[] = [];
      const keys: string[] = [];
      if (l.notify_due || l.notify_overdue) {
        const { data: tasks } = await sb.from("tasks").select("id, title, next_due, homes(address)").eq("user_id", l.user_id).lte("next_due", week).not("next_due", "is", null);
        for (const t of tasks ?? []) {
          const overdue = t.next_due! < today;
          if (overdue ? !l.notify_overdue : !l.notify_due) continue;
          const key = `${overdue ? "over" : "due"}:${t.id}:${t.next_due}`;
          const { data: seen } = await sb.from("telegram_notices").select("key").eq("key", key).maybeSingle();
          if (seen) continue;
          keys.push(key);
          lines.push(`${overdue ? "⚠️ Overdue" : "Due soon"}: ${t.title} (${t.next_due})`);
        }
      }
      if (l.notify_low_balance) {
        const w = await import("@/lib/txc-wallet.server");
        if (w.seedConfigured()) {
          const [bal, s] = await Promise.all([w.availableBalance(l.user_id), w.getSettings()]);
          const key = `low:${l.user_id}:${today.slice(0, 7)}`;
          if (bal < s.low_balance_txc) {
            const { data: seen } = await sb.from("telegram_notices").select("key").eq("key", key).maybeSingle();
            if (!seen) { keys.push(key); lines.push("The coffers are running low. Top up in Castle Keeper → Treasury to keep the Keeper on duty."); }
          }
        }
      }
      if (!lines.length) continue;
      await send(l.chat_id, `A word from the Keeper:\n\n${lines.join("\n")}\n\nReply "/log what you did" when it's sorted.`);
      await sb.from("telegram_notices").insert(keys.map((key) => ({ key, user_id: l.user_id })));
      sent++;
    } catch (e) { console.error("reminder", l.user_id, e); }
  }
  return { sent };
}
