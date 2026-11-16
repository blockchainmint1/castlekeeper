import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Send, Bell, MessageSquare, Camera, Mail, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { WEEKDAYS } from "@/lib/email-rules";
import { getEmailPrefs, saveEmailPrefs, getTelegramSettings, createTelegramLink, updateTelegramSettings, disconnectTelegram } from "@/lib/settings.functions";

export const Route = createFileRoute("/_authenticated/settings")({ staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Settings — Castle Keeper" },
    { name: "description", content: "Telegram reminders and chatting with the Keeper from your phone." },
    { property: "og:title", content: "Settings — Castle Keeper" },
    { property: "og:description", content: "Set up Telegram notifications and AI chat." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: SettingsPage,
});

type Prefs = { notify_due: boolean; notify_overdue: boolean; notify_low_balance: boolean; chat_enabled: boolean };

function SettingsPage() {
  const qc = useQueryClient();
  const fetchS = useServerFn(getTelegramSettings);
  const mkLink = useServerFn(createTelegramLink);
  const save = useServerFn(updateTelegramSettings);
  const unlink = useServerFn(disconnectTelegram);
  const s = useQuery({ queryKey: ["tg-settings"], queryFn: () => fetchS(), refetchInterval: (q) => (q.state.data?.link ? false : 5000) });
  const [linkUrl, setLinkUrl] = useState<string | null>(null);
  const link = s.data?.link;

  async function update(patch: Partial<Prefs> & { default_home_id?: string | null }) {
    try { await save({ data: patch }); qc.invalidateQueries({ queryKey: ["tg-settings"] }); toast.success("Saved"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save"); }
  }

  const toggles: Array<{ key: keyof Prefs; label: string; hint: string }> = [
    { key: "notify_due", label: "Upcoming jobs", hint: "A nudge when a job is due within 7 days." },
    { key: "notify_overdue", label: "Overdue jobs", hint: "When something slips past its date." },
    { key: "notify_low_balance", label: "Low credits", hint: "When your coffers run low (at most once a month)." },
    { key: "chat_enabled", label: "AI chat in Telegram", hint: "Ask the Keeper questions and send photos. Uses credits, same as the app." },
  ];

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-4xl font-bold">Settings</h1>
      <ProfileCard />
      <EmailCard />
      <section className="mt-8 rounded-lg border bg-card p-6 shadow-card">
        <h2 className="flex items-center gap-2 text-xl font-semibold"><Send className="h-5 w-5 text-accent" /> Telegram</h2>
        <p className="mt-1 text-sm text-muted-foreground">Get reminders on your phone, ask the Keeper anything, snap photos for advice, and log jobs with proof — all from Telegram.</p>
        {s.isLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading…</p> : !link ? (
          <div className="mt-5 space-y-3">
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              <li>Tap <b>Connect Telegram</b> below.</li>
              <li>Telegram opens our bot, <b>@castlekeeper_notify_bot</b>. Press <b>Start</b>.</li>
              <li>Come back here — it connects within a few seconds.</li>
            </ol>
            {linkUrl ? (
              <div className="space-y-2">
                <Button asChild><a href={linkUrl} target="_blank" rel="noreferrer">Open Telegram</a></Button>
                <p className="text-xs text-muted-foreground">This link works once and expires in 15 minutes. Waiting for you to press Start…</p>
              </div>
            ) : (
              <Button onClick={async () => { try { setLinkUrl((await mkLink()).url); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't make a link"); } }}>Connect Telegram</Button>
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <p className="text-sm">Connected{link.username ? <> as <b>@{link.username}</b></> : null} since {new Date(link.linked_at).toLocaleDateString()}.</p>
            <div className="space-y-4">
              {toggles.map((t) => (
                <div key={t.key} className="flex items-start justify-between gap-4">
                  <div><Label htmlFor={t.key}>{t.label}</Label><p className="text-xs text-muted-foreground">{t.hint}</p></div>
                  <Switch id={t.key} checked={link[t.key]} onCheckedChange={(v) => void update({ [t.key]: v })} />
                </div>
              ))}
            </div>
            {s.data!.homes.length > 1 && (
              <div>
                <Label htmlFor="home">Home the bot talks about</Label>
                <select id="home" className="mt-1 block w-full rounded-md border bg-background px-3 py-2 text-sm" value={link.default_home_id ?? s.data!.homes[0]!.id} onChange={(e) => void update({ default_home_id: e.target.value })}>
                  {s.data!.homes.map((h) => <option key={h.id} value={h.id}>{h.address}</option>)}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">You can also switch in Telegram with /home.</p>
              </div>
            )}
            <div className="rounded-md bg-secondary p-4 text-sm">
              <div className="mb-2 font-medium">In Telegram you can:</div>
              <ul className="space-y-1">
                <li className="flex gap-2"><MessageSquare className="h-4 w-4 shrink-0 text-accent" /> Type any question about your home.</li>
                <li className="flex gap-2"><Camera className="h-4 w-4 shrink-0 text-accent" /> Send a photo for a diagnosis, or add the caption <code>/log what you did</code> to save it as proof.</li>
                <li className="flex gap-2"><Bell className="h-4 w-4 shrink-0 text-accent" /> <code>/due</code> for what's coming up, <code>/log Changed filter</code> to record a job, <code>/stop</code> to disconnect.</li>
              </ul>
            </div>
            <Button variant="outline" onClick={async () => { await unlink(); qc.invalidateQueries({ queryKey: ["tg-settings"] }); setLinkUrl(null); toast.success("Telegram disconnected"); }}>Disconnect Telegram</Button>
          </div>
        )}
      </section>
    </main>
  );
}

function ProfileCard() {
  const { data: email } = useQuery({ queryKey: ["my-email"], queryFn: async () => (await supabase.auth.getUser()).data.user?.email ?? null });
  return (
    <section className="mt-8 rounded-lg border bg-card p-6 shadow-card">
      <h2 className="flex items-center gap-2 text-xl font-semibold"><Mail className="h-5 w-5 text-accent" /> Profile</h2>
      <p className="mt-1 text-sm text-muted-foreground">Email notifications go to the address on your honest.money profile. It updates here each time you sign in.</p>
      <div className="mt-4 rounded-md border bg-muted/40 px-4 py-3">
        <div className="text-xs text-muted-foreground">Notification email</div>
        <div className="font-medium">{email ?? "—"}</div>
      </div>
      <Button asChild variant="outline" className="mt-4">
        <a href="https://honest.money/dashboard/account" target="_blank" rel="noreferrer">Manage profile at HME <ExternalLink className="ml-1 h-4 w-4" /></a>
      </Button>
    </section>
  );
}

type EmailPrefs = { frequency: "off" | "daily" | "weekly" | "monthly"; weekday: number; hour: number; timezone: string; notify_due: boolean; notify_overdue: boolean; notify_low_balance: boolean };

function EmailCard() {
  const qc = useQueryClient();
  const fetchP = useServerFn(getEmailPrefs);
  const save = useServerFn(saveEmailPrefs);
  const q = useQuery({ queryKey: ["email-prefs"], queryFn: () => fetchP() });
  const p = q.data as EmailPrefs | undefined;
  async function update(patch: Partial<EmailPrefs>) {
    if (!p) return;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || p.timezone;
    try { await save({ data: { ...p, timezone: tz, ...patch } }); qc.invalidateQueries({ queryKey: ["email-prefs"] }); toast.success("Saved"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save"); }
  }
  const hourLabel = (h: number) => `${h % 12 || 12}:00 ${h < 12 ? "AM" : "PM"}`;
  const sel = "mt-1 block w-full rounded-md border bg-background px-3 py-2 text-sm";
  return (
    <section className="mt-8 rounded-lg border bg-card p-6 shadow-card">
      <h2 className="flex items-center gap-2 text-xl font-semibold"><Bell className="h-5 w-5 text-accent" /> Email reminders</h2>
      <p className="mt-1 text-sm text-muted-foreground">One tidy summary of what's due, on your schedule. No daily nagging unless you ask for it.</p>
      {!p ? <p className="mt-4 text-sm text-muted-foreground">Loading…</p> : (
        <div className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div><Label htmlFor="freq">How often</Label>
              <select id="freq" className={sel} value={p.frequency} onChange={(e) => void update({ frequency: e.target.value as EmailPrefs["frequency"] })}>
                <option value="weekly">Once a week</option><option value="monthly">Once a month (the 1st)</option><option value="daily">Every day</option><option value="off">Never</option>
              </select></div>
            {p.frequency === "weekly" && <div><Label htmlFor="day">Day</Label>
              <select id="day" className={sel} value={p.weekday} onChange={(e) => void update({ weekday: Number(e.target.value) })}>
                {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select></div>}
            {p.frequency !== "off" && <div><Label htmlFor="hour">Time</Label>
              <select id="hour" className={sel} value={p.hour} onChange={(e) => void update({ hour: Number(e.target.value) })}>
                {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
              </select></div>}
          </div>
          {p.frequency !== "off" && <>
            <p className="text-xs text-muted-foreground">Times are in your time zone ({p.timezone.replace(/_/g, " ")}). Each email only arrives if there's something worth saying.</p>
            {([["notify_overdue", "Overdue jobs"], ["notify_due", "Coming up soon"], ["notify_low_balance", "Low credits"]] as const).map(([k, label]) => (
              <div key={k} className="flex items-center justify-between gap-4"><Label htmlFor={`e-${k}`}>{label}</Label>
                <Switch id={`e-${k}`} checked={p[k]} onCheckedChange={(v) => void update({ [k]: v })} /></div>
            ))}
          </>}
        </div>
      )}
    </section>
  );
}
