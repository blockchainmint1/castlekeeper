import { AwsClient } from "aws4fetch";

/** Sends one email through Amazon SES (v2 API). Needs AWS_SES_* secrets plus AWS_SES_FROM (a verified sender). */
export async function sendEmail(to: string, subject: string, text: string, html: string) {
  const region = process.env["AWS_SES_REGION"], from = process.env["AWS_SES_FROM"];
  const id = process.env["AWS_SES_ACCESS_KEY_ID"], secret = process.env["AWS_SES_SECRET_ACCESS_KEY"];
  if (!region || !from || !id || !secret) throw new Error("Email sending isn't configured (AWS_SES_FROM missing?)");
  const aws = new AwsClient({ accessKeyId: id, secretAccessKey: secret, region, service: "ses" });
  const res = await aws.fetch(`https://email.${region}.amazonaws.com/v2/email/outbound-emails`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ FromEmailAddress: from, Destination: { ToAddresses: [to] }, Content: { Simple: { Subject: { Data: subject }, Body: { Text: { Data: text }, Html: { Data: html } } } } }),
  });
  if (!res.ok) throw new Error(`SES ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Runs hourly; each member gets their digest at their chosen local day/hour. */
export async function sendEmailDigests(now = new Date()) {
  const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
  const { emailDigestDue } = await import("@/lib/email-rules");
  const { data: prefs } = await sb.from("email_prefs").select("*").neq("frequency", "off");
  const today = now.toISOString().slice(0, 10);
  let sent = 0;
  for (const p of prefs ?? []) {
    if (!emailDigestDue(p as never, now)) continue;
    try {
      const { data: u } = await sb.auth.admin.getUserById(p.user_id);
      const to = u.user?.email;
      if (!to) continue;
      const horizon = new Date(now.getTime() + (p.frequency === "monthly" ? 31 : p.frequency === "weekly" ? 7 : 3) * 86400_000).toISOString().slice(0, 10);
      const { data: tasks } = await sb.from("tasks").select("title, next_due, homes(address)").eq("user_id", p.user_id).not("next_due", "is", null).lte("next_due", horizon).order("next_due");
      const over: string[] = [], soon: string[] = [];
      for (const t of tasks ?? []) {
        const line = `${t.title} — ${t.next_due}`;
        if (t.next_due! < today) { if (p.notify_overdue) over.push(line); } else if (p.notify_due) soon.push(line);
      }
      let low = false;
      if (p.notify_low_balance) {
        const w = await import("@/lib/txc-wallet.server");
        if (w.seedConfigured()) { const [bal, s] = await Promise.all([w.availableBalance(p.user_id), w.getSettings()]); low = bal < s.low_balance_txc; }
      }
      if (!over.length && !soon.length && !low) { await sb.from("email_prefs").update({ last_sent_at: now.toISOString() }).eq("user_id", p.user_id); continue; }
      const sec = (h: string, items: string[]) => items.length ? `${h}\n${items.map((i) => `• ${i}`).join("\n")}\n\n` : "";
      const lowMsg = low ? "The coffers are running low. Top up under Treasury to keep the Keeper on duty.\n\n" : "";
      const text = `A word from the Keeper.\n\n${sec("Overdue:", over)}${sec("Coming up:", soon)}${lowMsg}Log what you did at https://castlekeeper.ai/homes\n\nChange how often you hear from us: https://castlekeeper.ai/settings\n\nCastle Keeper is a tracking app, not a repair authority. Check local codes and consult a professional.`;
      const hsec = (h: string, items: string[]) => items.length ? `<h3>${h}</h3><ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : "";
      const html = `<div style="font-family:Georgia,serif;max-width:560px"><h2>A word from the Keeper</h2>${hsec("Overdue", over)}${hsec("Coming up", soon)}${low ? `<p>${lowMsg}</p>` : ""}<p><a href="https://castlekeeper.ai/homes">Log what you did</a></p><p style="font-size:12px;color:#666">Change how often you hear from us in <a href="https://castlekeeper.ai/settings">Settings</a>. Castle Keeper is a tracking app, not a repair authority. Check local codes and consult a professional.</p></div>`;
      await sendEmail(to, over.length ? `Castle Keeper: ${over.length} job${over.length > 1 ? "s" : ""} overdue` : "Castle Keeper: your upkeep digest", text, html);
      await sb.from("email_prefs").update({ last_sent_at: now.toISOString() }).eq("user_id", p.user_id);
      sent++;
    } catch (e) { console.error("email digest", p.user_id, e); }
  }
  return { sent };
}
