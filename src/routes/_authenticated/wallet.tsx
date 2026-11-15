import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Coins, Copy, CreditCard } from "lucide-react";
import { getMyWallet } from "@/lib/billing.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/wallet")({
  head: () => ({ meta: [
    { title: "Treasury — Castle Keeper" },
    { name: "description", content: "Your Castle Keeper TXC balance, deposit address and charges." },
    { property: "og:title", content: "Treasury — Castle Keeper" },
    { property: "og:description", content: "Top up your castle's coffers with TEXITcoin." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: WalletPage,
});

const LABEL: Record<string, string> = { deposit: "TXC deposit", grant: "Welcome TXC", purchase: "Card top-up" };
const FEATURE: Record<string, string> = { address_survey: "Castle survey", build_plan: "Upkeep plan", helper: "Asked the Keeper", helper_photo: "Photo help", label_scan: "Label scan", home_plan: "Monthly home plan" };
const PACKS = [10, 25, 50];

function WalletPage() {
  const fetchWallet = useServerFn(getMyWallet);
  const { data, isLoading, error } = useQuery({ queryKey: ["my-wallet"], queryFn: () => fetchWallet() });
  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 4 });

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <p className="text-sm font-medium uppercase tracking-wide text-accent">The treasury</p>
      <h1 className="mt-1 mb-2 text-4xl font-bold">Your castle's coffers</h1>
      <p className="mb-8 text-muted-foreground">Castle Keeper runs on TEXITcoin (TXC). The Keeper's advice, label scans and surveys draw a little from here.</p>
      {data?.isAdmin && <p className="mb-6"><Link to="/admin/billing" className="text-primary underline">Billing admin →</Link></p>}
      {isLoading && <p className="text-muted-foreground">Counting the coins…</p>}
      {error && <p className="text-destructive">{(error as Error).message}</p>}
      {data && !data.configured && <div className="rounded-lg border bg-card p-6 shadow-card">The treasury is still being built. Everything is free until it opens.</div>}
      {data?.configured && (
        <div className="grid gap-5">
          <section className="grid gap-4 rounded-lg border bg-card p-6 shadow-card sm:grid-cols-3">
            <div><div className="text-xs uppercase text-muted-foreground">Available</div><div className={`text-3xl font-bold ${data.available < data.lowBalanceTxc ? "text-destructive" : ""}`}>{fmt(data.available)} TXC</div><div className="text-sm text-muted-foreground">≈ ${(data.available * data.rate).toFixed(2)}</div></div>
            <div><div className="text-xs uppercase text-muted-foreground">TXC price</div><div className="text-3xl font-bold">${data.rate.toFixed(4)}</div><div className="text-sm text-muted-foreground">{data.liveRate ? "Live market rate" : "Fallback rate (live feed unavailable)"}</div></div>
            <div><div className="text-xs uppercase text-muted-foreground">Monthly plan per home</div><div className="text-3xl font-bold">{data.homeMonthUsd > 0 ? `$${data.homeMonthUsd.toFixed(2)}` : "Free"}</div><div className="text-sm text-muted-foreground">Paid in TXC at market</div></div>
            {data.available < data.lowBalanceTxc && <p className="text-sm text-destructive sm:col-span-3">The coffers are running low, I'm afraid. Top up to keep the Keeper on duty.</p>}
          </section>

          <section className="rounded-lg border bg-card p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><Coins className="h-5 w-5 text-accent" /> Deposit TXC</h2>
            <p className="mt-1 text-sm text-muted-foreground">Send TXC to your personal address. It's added after one confirmation, usually within a few minutes.</p>
            <div className="mt-4 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="rounded bg-background p-3"><QRCodeSVG value={data.address} size={140} /></div>
              <div className="min-w-0">
                <code className="block break-all rounded bg-muted px-3 py-2 text-sm">{data.address}</code>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => { navigator.clipboard.writeText(data.address); toast.success("Address copied"); }}><Copy className="h-4 w-4" /> Copy address</Button>
                <p className="mt-2 text-xs text-muted-foreground">Only send TEXITcoin (TXC) to this address.</p>
              </div>
            </div>
          </section>

          <section className="rounded-lg border bg-card p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><CreditCard className="h-5 w-5 text-accent" /> Top up with a card</h2>
            <p className="mt-1 text-sm text-muted-foreground">Buy a pack and we'll add TXC at the market price. Coming soon.</p>
            <div className="mt-4 grid grid-cols-3 gap-3">{PACKS.map((p) => <Button key={p} variant="outline" size="lg" disabled>${p}</Button>)}</div>
          </section>

          <section className="rounded-lg border bg-card p-6 shadow-card">
            <h2 className="text-xl font-semibold">The ledger</h2>
            {data.ledger.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nothing yet.</p> : (
              <ul className="mt-3 divide-y text-sm">{data.ledger.map((r) => {
                const txid = r.reference?.match(/^(?:settle|txc):([0-9a-f]{64})/)?.[1];
                return (
                  <li key={r.id} className="flex justify-between gap-3 py-2">
                    <span><span className="font-medium">{r.kind === "charge" ? FEATURE[r.feature ?? ""] ?? "Charge" : LABEL[r.kind] ?? r.kind}</span>
                      <span className="text-muted-foreground"> · {new Date(r.created_at).toLocaleString()}{r.usd != null ? ` · $${r.usd.toFixed(r.usd < 0.1 ? 4 : 2)}` : ""}</span>
                      {txid && <> · <a className="text-primary underline" href={`https://mempool.texitcoin.org/tx/${txid}`} target="_blank" rel="noreferrer">view</a></>}</span>
                    <span className={r.txc < 0 ? "text-destructive" : "text-primary"}>{r.txc > 0 ? "+" : ""}{fmt(r.txc)} TXC</span>
                  </li>);
              })}</ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
