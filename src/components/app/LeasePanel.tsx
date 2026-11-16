import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, FileUp, Loader2, ScrollText } from "lucide-react";
import { analyzeLease, type LeaseBreakdown } from "@/lib/home.functions";
import { uploadLease } from "@/components/app/upload";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const riskColor = { high: "bg-destructive text-destructive-foreground", medium: "bg-accent text-accent-foreground", low: "" } as const;

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (<div className="rounded-lg border bg-card p-5 shadow-card"><h3 className="mb-2 font-semibold">{title}</h3>
    <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></div>);
}

export function LeasePanel({ homeId, lease, readOnly = false }: { homeId: string; lease: unknown; readOnly?: boolean }) {
  const qc = useQueryClient();
  const run = useServerFn(analyzeLease);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const l = lease as LeaseBreakdown | null;

  async function pick(f?: File) {
    if (!f) return;
    setBusy(true);
    try {
      const leasePath = await uploadLease(f);
      const r = await run({ data: { homeId, leasePath } });
      toast.success(`Lease read: ${r.duties} things on you, ${r.tasks} added to your plan.`);
      await Promise.all([qc.invalidateQueries({ queryKey: ["home", homeId] }), qc.invalidateQueries({ queryKey: ["tasks", homeId] })]);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't read the lease."); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  }

  const upload = readOnly ? null : (
    <>
      <input ref={input} type="file" accept="application/pdf,image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <Button onClick={() => input.current?.click()} disabled={busy} variant={l ? "outline" : "default"}>
        {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Reading every clause… (~1 min)</> : <><FileUp className="h-4 w-4" /> {l ? "Upload a new lease" : "Upload your lease"}</>}
      </Button>
    </>
  );

  if (!l) return (
    <div className="max-w-2xl rounded-lg border bg-card p-8 shadow-card">
      <ScrollText className="h-8 w-8 text-accent" />
      <h2 className="mt-3 text-2xl font-bold">What does your lease make you responsible for?</h2>
      <p className="mt-2 text-muted-foreground">Upload the signed lease (PDF or photos). The Keeper reads the fine print and lists every chore, deadline and repair that's on you — with the clause it came from — then adds the recurring ones to your plan so you stay out of default and keep your deposit.</p>
      <div className="mt-6">{upload}</div>
      <p className="mt-4 text-xs text-muted-foreground">Kept private to you. This is a plain-English summary, not legal advice — check anything important with your landlord or a lawyer.</p>
    </div>
  );

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl"><p>{l.summary}</p>
          <p className="mt-2 text-sm text-muted-foreground">{[l.lease_start && `Starts ${l.lease_start}`, l.lease_end && `Ends ${l.lease_end}`, l.rent && `Rent ${l.rent}`].filter(Boolean).join(" · ")}</p></div>
        {upload}
      </div>
      {l.red_flags.length > 0 && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-5">
          <h3 className="mb-2 flex items-center gap-2 font-semibold text-destructive"><AlertTriangle className="h-4 w-4" /> Clauses that could cost you</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">{l.red_flags.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>)}
      <div className="rounded-lg border bg-card p-5 shadow-card">
        <h3 className="mb-3 text-lg font-semibold">On you, the tenant</h3>
        <ul className="divide-y">{l.tenant_duties.map((d, i) => (
          <li key={i} className="py-3">
            <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{d.title}</span>
              <Badge variant="outline" className={riskColor[d.cost_risk]}>{d.cost_risk} cost if missed</Badge>
              {d.frequency_months ? <Badge variant="secondary">In your plan</Badge> : null}</div>
            <p className="mt-1 text-sm text-muted-foreground">{d.detail}</p>
            <p className="mt-1 text-xs italic text-muted-foreground">{d.clause}</p>
          </li>))}</ul>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <List title="The landlord's job" items={l.landlord_duties.map((d) => `${d.title} — ${d.clause}`)} />
        <List title="Deadlines & notices" items={l.notice_rules} />
        <List title="Moving out (keep your deposit)" items={l.move_out} />
        <List title="Worth asking your landlord" items={l.unclear} />
      </div>
      <p className="text-xs text-muted-foreground">Plain-English summary, not legal advice. Your signed lease and local tenant law always win — check anything important with your landlord or a lawyer.</p>
    </div>
  );
}
