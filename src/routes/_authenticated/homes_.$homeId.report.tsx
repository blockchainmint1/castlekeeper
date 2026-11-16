import { DISCLAIMER } from "@/lib/home.functions";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { complianceScore, dueStatus, frequencyLabel } from "@/lib/schedule";
import { todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/app/Brand";
import { DOCUMENT_PREFIX } from "@/lib/document-records";

export const Route = createFileRoute("/_authenticated/homes_/$homeId/report")({ staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Proof of maintenance report — Castle Keeper" }, { name: "description", content: "Printable proof of maintenance for home warranty claims." }, { property: "og:title", content: "Proof of maintenance report — Castle Keeper" }, { property: "og:description", content: "Printable proof of maintenance for home warranty claims." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Report,
});

function Report() {
  const { homeId } = Route.useParams();
  const q = useQuery({
    queryKey: ["report", homeId],
    queryFn: async () => {
      const [h, t, e] = await Promise.all([
        supabase.from("homes").select("address").eq("id", homeId).single(),
        supabase.from("tasks").select("*").eq("home_id", homeId).order("next_due"),
        supabase.from("log_entries").select("*, log_media(sha256,mime,size_bytes,created_at)").eq("home_id", homeId).not("title", "like", `${DOCUMENT_PREFIX}%`).order("performed_on", { ascending: false }),
      ]);
      return { home: h.data, tasks: t.data ?? [], entries: e.data ?? [] };
    },
  });
  if (!q.data?.home) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;
  const { home, tasks, entries } = q.data;
  const today = todayISO();
  const crit = tasks.filter((t) => t.warranty_critical);

  function exportManifest() {
    const manifest = { app: "Castle Keeper", version: 1, generated_at: new Date().toISOString(), address: home!.address,
      records: entries.map((e) => ({ id: e.id, title: e.title, performed_on: e.performed_on, performed_by: e.performed_by, logged_at: e.created_at, files: e.log_media.map((m) => ({ sha256: m.sha256, mime: m.mime, size_bytes: m.size_bytes })) })) };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" }));
    a.download = `castle-keeper-proof-${today}.json`; a.click();
  }
  return (
    <main className="mx-auto max-w-4xl bg-card px-8 py-10">
      <div className="no-print mb-6 flex gap-2"><Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / PDF</Button><Button variant="outline" onClick={exportManifest}><Download className="h-4 w-4" /> Fingerprint manifest</Button></div>
      <Brand />
      <h1 className="mt-4 text-3xl font-bold">Proof of Maintenance</h1>
      <p className="text-muted-foreground">{home.address} · generated {today}</p>
      <div className="mt-6 rounded-lg border p-5"><div className="text-sm text-muted-foreground">Warranty-critical compliance</div><div className="font-display text-4xl">{complianceScore(tasks, today)}%</div><div className="text-sm">{crit.filter((t) => dueStatus(t.next_due, today) !== "overdue").length} of {crit.length} warranty-critical tasks are up to date</div></div>
      <h2 className="mt-8 text-xl font-bold">Warranty-critical tasks</h2>
      <table className="mt-2 w-full text-sm"><thead><tr className="border-b text-left"><th className="py-2">Task</th><th>How often</th><th>Last done</th><th>Next due</th></tr></thead>
        <tbody>{crit.map((t) => <tr key={t.id} className="border-b"><td className="py-2">{t.title}</td><td>{frequencyLabel(t.frequency_months)}</td><td>{t.last_done ?? "—"}</td><td className={dueStatus(t.next_due, today) === "overdue" ? "text-destructive" : ""}>{t.next_due}</td></tr>)}</tbody></table>
      <h2 className="mt-8 text-xl font-bold">Maintenance records</h2>
      <p className="text-xs text-muted-foreground">Records are permanent once saved. Each file's SHA-256 fingerprint can be checked against the original.</p>
      {entries.map((e) => (
        <div key={e.id} className="mt-3 border-b pb-3 text-sm">
          <div className="flex justify-between font-semibold"><span>{e.title}</span><span>{e.performed_on}</span></div>
          <div className="text-muted-foreground">{e.performed_by ? `By ${e.performed_by} · ` : ""}logged {new Date(e.created_at).toLocaleString()}</div>
          {e.notes && <div>{e.notes}</div>}
          {e.log_media.map((m) => <div key={m.sha256} className="break-all font-mono text-xs text-muted-foreground">{m.mime} · {m.sha256}</div>)}
        </div>))}
      <p className="mt-8 text-xs text-muted-foreground">{DISCLAIMER}</p>
    </main>
  );
}
