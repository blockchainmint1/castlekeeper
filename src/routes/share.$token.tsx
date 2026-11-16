import { createFileRoute, notFound } from "@tanstack/react-router";
import { ExternalLink, Fingerprint, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/app/Brand";
import { Footer } from "@/components/app/Footer";
import { getSharedRecord } from "@/lib/share.functions";
import { complianceScore, dueStatus, frequencyLabel } from "@/lib/schedule";
import { todayISO } from "@/lib/dates";
import { DISCLAIMER } from "@/lib/home.functions";

export const Route = createFileRoute("/share/$token")({ staticData: { sitemap: false },
  loader: async ({ params }) => {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(params.token)) throw notFound();
    const r = await getSharedRecord({ data: { token: params.token } });
    if (!r) throw notFound();
    return r;
  },
  head: () => ({ meta: [
    { title: "Shared maintenance record — Castle Keeper" },
    { name: "description", content: "A view-only proof-of-maintenance record shared by a homeowner." },
    { property: "og:title", content: "Shared maintenance record — Castle Keeper" },
    { property: "og:description", content: "View-only proof of maintenance, with fingerprinted photos." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  notFoundComponent: () => <div className="grid min-h-screen place-items-center p-8 text-center"><p className="font-display text-3xl">This record isn't shared any more.</p></div>,
  component: Shared,
});

function Shared() {
  const d = Route.useLoaderData();
  const today = todayISO();
  const crit = d.tasks.filter((t) => t.warranty_critical);
  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto max-w-4xl px-6 py-10">
        <Brand />
        <p className="mt-6 text-xs uppercase tracking-[0.25em] text-muted-foreground">View-only maintenance record{d.label ? ` · for ${d.label}` : ""}</p>
        <h1 className="mt-1 font-display text-4xl">{d.home.address}</h1>
        <p className="text-sm text-muted-foreground">Kept in Castle Keeper since {new Date(d.home.since).toLocaleDateString()} · viewed {today}{d.expiresAt ? ` · link valid until ${new Date(d.expiresAt).toLocaleDateString()}` : ""}</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Stat label="Warranty-critical up to date" value={`${complianceScore(d.tasks, today)}%`} />
          <Stat label="Maintenance records" value={String(d.entries.length)} />
          <Stat label="Fingerprinted files" value={String(d.entries.reduce((n, e) => n + e.media.length, 0))} />
        </div>
        {d.home.ffUrl && <a href={d.home.ffUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-primary underline">File Fingerprint asset <ExternalLink className="h-3 w-3" /></a>}

        <h2 className="mt-10 text-xl font-bold">Warranty-critical tasks</h2>
        <table className="mt-2 w-full text-sm"><thead><tr className="border-b text-left"><th className="py-2">Task</th><th>How often</th><th>Last done</th><th>Next due</th></tr></thead>
          <tbody>{crit.map((t, i) => <tr key={i} className="border-b"><td className="py-2">{t.title}</td><td>{frequencyLabel(t.frequency_months)}</td><td>{t.last_done ?? "—"}</td><td className={dueStatus(t.next_due, today) === "overdue" ? "text-destructive" : ""}>{t.next_due}</td></tr>)}</tbody></table>

        {d.items.length > 0 && <>
          <h2 className="mt-10 text-xl font-bold">Systems & equipment</h2>
          <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">{d.items.map((it, i) => <li key={i} className="rounded border bg-card p-3"><div className="font-semibold">{it.name}</div><div className="text-muted-foreground">{[it.brand, it.model, it.serial && `S/N ${it.serial}`, it.manufactured].filter(Boolean).join(" · ") || it.category}</div></li>)}</ul>
        </>}

        <h2 className="mt-10 text-xl font-bold">Maintenance records</h2>
        <p className="text-xs text-muted-foreground">Records can't be edited or deleted once saved. Each file's SHA-256 fingerprint can be checked against the original. The "done on" date is the homeowner's statement; "logged" is when Castle Keeper received it.</p>
        {d.entries.length === 0 && <p className="mt-3 italic text-muted-foreground">No records logged yet.</p>}
        {d.entries.map((e: (typeof d.entries)[number]) => (
          <article key={e.id} className="mt-4 rounded-lg border bg-card p-4 shadow-card">
            <div className="flex flex-wrap justify-between gap-2 font-semibold"><span>{e.title}</span><span>Done {e.performed_on}</span></div>
            <div className="text-sm text-muted-foreground">{e.performed_by ? `By ${e.performed_by} · ` : ""}logged {new Date(e.logged_at).toLocaleString()}</div>
            {e.notes && <p className="mt-1 text-sm">{e.notes}</p>}
            {e.media.map((m: (typeof e.media)[number]) => (
              <div key={m.id} className="mt-3 flex flex-wrap items-center gap-3">
                {m.url && (m.mime.startsWith("video") ? <video src={m.url} controls className="h-28 rounded" /> : m.mime.startsWith("image") ? <a href={m.url} target="_blank" rel="noreferrer"><img src={m.url} alt={`Proof: ${e.title}`} className="h-28 w-28 rounded object-cover" /></a> : <a href={m.url} className="text-sm text-primary underline" target="_blank" rel="noreferrer">Open file</a>)}
                <div className="min-w-0 flex-1 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1"><Fingerprint className="h-3 w-3 shrink-0" /><span className="break-all font-mono">{m.sha256}</span></div>
                  {m.seal?.status === "anchored" && <div className="mt-1 flex items-center gap-1 text-primary"><ShieldCheck className="h-3 w-3" /> Sealed on chain{m.seal.public_url && <> · <a className="underline" href={m.seal.public_url} target="_blank" rel="noreferrer">verify</a></>}</div>}
                </div>
              </div>))}
          </article>))}
        <p className="mt-10 text-xs text-muted-foreground">{DISCLAIMER}</p>
      </main>
      <Footer />
    </div>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border bg-card p-4"><div className="text-sm text-muted-foreground">{label}</div><div className="font-display text-3xl">{value}</div></div>;
}
