import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getBillingAdmin, runSweep, scanNow, updateBillingSettings } from "@/lib/billing.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/admin/billing")({ staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Billing admin — Castle Keeper" }, { name: "description", content: "TXC treasury, pricing and member wallets." },
    { property: "og:title", content: "Billing admin — Castle Keeper" }, { property: "og:description", content: "TXC treasury, pricing and member wallets." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminBilling,
});

const FIELDS = [
  ["markup", "Markup on AI cost (×)"], ["txc_usd_rate", "Fallback TXC price (USD)"], ["free_txc", "Welcome gift (TXC)"],
  ["low_balance_txc", "Low-balance warning (TXC)"], ["home_month_usd", "Monthly plan per home (USD, 0 = off)"],
] as const;

function AdminBilling() {
  const qc = useQueryClient();
  const get = useServerFn(getBillingAdmin), save = useServerFn(updateBillingSettings), sweep = useServerFn(runSweep), scan = useServerFn(scanNow);
  const { data, error } = useQuery({ queryKey: ["billing-admin"], queryFn: () => get(), retry: false });
  const [vals, setVals] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  useEffect(() => { if (data) setVals(Object.fromEntries(FIELDS.map(([k]) => [k, String(data.settings[k])]))); }, [data]);
  async function act(name: string, fn: () => Promise<unknown>) {
    setBusy(name);
    try { const r = await fn(); toast.success(`${name}: ${JSON.stringify(r)}`); qc.invalidateQueries({ queryKey: ["billing-admin"] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); } finally { setBusy(""); }
  }
  if (error) return <main className="p-10 text-destructive">{(error as Error).message}</main>;
  if (!data) return <main className="p-10 text-muted-foreground">Loading…</main>;
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold">Billing admin</h1><Button variant="outline" asChild><Link to="/admin">Member overview</Link></Button></div>
      <section className="grid gap-2 rounded-lg border bg-card p-5 text-sm shadow-card">
        <div>Wallet seed: <strong>{data.seedConfigured ? "set" : "missing"}</strong> · Node access: <strong>{data.rpcConfigured ? "set" : "missing"}</strong></div>
        <div>Treasury: <code className="break-all">{data.treasury ?? "—"}</code> {data.treasuryBalance != null && <>· {data.treasuryBalance} TXC</>}</div>
        <div>TXC price: ${data.price.usd} ({data.price.live ? "live" : "fallback"})</div>
        <div className="flex gap-2 pt-2">
          <Button size="sm" disabled={!!busy} onClick={() => act("Scan & settle", () => scan())}>Scan deposits & settle</Button>
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => act("Sweep", () => sweep())}>Sweep to treasury</Button>
        </div>
      </section>
      <section className="rounded-lg border bg-card p-5 shadow-card">
        <h2 className="mb-3 font-semibold">Pricing</h2>
        <div className="grid gap-3 sm:grid-cols-2">{FIELDS.map(([k, l]) => <div key={k} className="grid gap-1"><Label htmlFor={k}>{l}</Label><Input id={k} type="number" step="any" value={vals[k] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [k]: e.target.value }))} /></div>)}</div>
        <Button className="mt-4" disabled={!!busy} onClick={() => act("Saved", () => save({ data: Object.fromEntries(FIELDS.map(([k]) => [k, Number(vals[k])])) as never }))}>Save pricing</Button>
      </section>
      <section className="rounded-lg border bg-card p-5 shadow-card">
        <h2 className="mb-3 font-semibold">Member wallets ({data.wallets.length})</h2>
        <ul className="divide-y text-sm">{data.wallets.map((w) => <li key={w.user_id} className="flex justify-between gap-3 py-2"><code className="break-all">{w.address}</code><span>#{w.derivation_index} · spent {w.spentTxc.toFixed(4)} TXC</span></li>)}</ul>
      </section>
    </main>
  );
}
