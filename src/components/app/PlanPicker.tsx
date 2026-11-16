import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UsageCheckout } from "@/components/app/UsageCheckout";
import { getMyMembership, getMembershipQuote, startMembershipFromCredits, setMembershipCancelled } from "@/lib/billing.functions";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createPortalSession } from "@/lib/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { PLANS } from "@/lib/plans";

export function PlanPicker({ onSkip, returnPath }: { onSkip?: () => void; returnPath: string }) {
  const fetchM = useServerFn(getMyMembership);
  const portal = useServerFn(createPortalSession);
  const env = (() => { try { return getStripeEnvironment(); } catch { return null; } })();
  const m = useQuery({ queryKey: ["membership", env], enabled: !!env, queryFn: () => fetchM({ data: { environment: env! } }) });
  const [buying, setBuying] = useState<"member_monthly" | "member_yearly" | null>(null);
  const current = m.data?.active ? m.data.sub?.price_id : "free";

  const qc = useQueryClient();
  const cancelTxc = useServerFn(setMembershipCancelled);
  const viaTxc = m.data?.sub?.environment === "txc";
  async function manage() {
    if (viaTxc) {
      const cancel = !m.data?.sub?.cancel_at_period_end;
      await cancelTxc({ data: { cancel } });
      toast.success(cancel ? "Membership won't renew. You keep it until the period ends." : "Membership will renew from your credits.");
      qc.invalidateQueries({ queryKey: ["membership"] });
      return;
    }
    const r = await portal({ data: { environment: env!, returnUrl: window.location.href } });
    if ("error" in r) throw new Error(r.error);
    window.open(r.url, "_blank");
  }

  return (
    <section className="rounded-lg border bg-card p-6 shadow-card">
      <h2 className="text-xl font-semibold">Choose your plan</h2>
      <p className="mt-1 text-sm text-muted-foreground">AI help and record storage are pay-as-you-go from your credits — members pay less. <Link to="/pricing" className="underline">See typical costs</Link>.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.id} className={`flex flex-col rounded-md border p-4 ${current === p.id ? "border-primary" : ""}`}>
            <div className="font-semibold">{p.name}</div>
            <p className="mt-1 text-sm font-medium text-primary">{p.features[0]}</p>
            <div className="mt-1 text-2xl font-bold">{p.price}<span className="text-sm font-normal text-muted-foreground">{p.per}</span></div>
            <p className="mt-2 flex-1 text-sm text-muted-foreground">{p.features.slice(-1)[0]}. {p.payg}.</p>
            {current === p.id ? <p className="mt-3 flex items-center gap-1 text-sm font-medium text-primary"><Check className="h-4 w-4" /> Your plan</p>
              : p.id === "free" ? (onSkip ? <Button variant="outline" className="mt-3" onClick={onSkip}>Stay free</Button> : null)
              : <Button className="mt-3" disabled={!env || m.data?.active} onClick={() => setBuying(p.id)}>Choose</Button>}
          </div>
        ))}
      </div>
      {m.data?.active && m.data.sub && (
        <p className="mt-3 text-sm text-muted-foreground">
          {m.data.sub.cancel_at_period_end || m.data.sub.status === "canceled" ? "Ends" : "Renews"} {m.data.sub.current_period_end ? new Date(m.data.sub.current_period_end).toLocaleDateString() : ""}.{" "}
          {viaTxc && !m.data.sub.cancel_at_period_end ? "Paid from your TXC credits. " : null}<button className="underline" onClick={() => void manage()}>{viaTxc ? (m.data.sub.cancel_at_period_end ? "Keep renewing" : "Cancel renewal") : "Manage or cancel"}</button> (you keep access until the period ends).
        </p>
      )}
      <Dialog open={buying !== null} onOpenChange={(o) => { if (!o) setBuying(null); }}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader><DialogTitle>Castle Keeper membership</DialogTitle></DialogHeader>
          {buying && <MembershipFromCredits key={buying} plan={buying === "member_yearly" ? "yearly" : "monthly"} returnPath={returnPath} onDone={() => { setBuying(null); qc.invalidateQueries({ queryKey: ["membership"] }); }} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function MembershipFromCredits({ plan, returnPath, onDone }: { plan: "monthly" | "yearly"; returnPath: string; onDone: () => void }) {
  const quote = useServerFn(getMembershipQuote);
  const start = useServerFn(startMembershipFromCredits);
  const q = useQuery({ queryKey: ["membership-quote", plan], queryFn: () => quote({ data: { plan } }), refetchInterval: 10_000 });
  const [busy, setBusy] = useState(false);
  if (!q.data) return <p className="text-sm text-muted-foreground">Checking your credits…</p>;
  if (!q.data.configured) return <p className="text-sm">Credits aren't switched on yet.</p>;
  const { txc, available } = q.data;
  const enough = available >= txc;
  const yearly = plan === "yearly";
  const usd = yearly ? 99 : 9;
  const pack = yearly ? "usage_50" : "usage_10";
  async function go() {
    setBusy(true);
    try {
      const r = await start({ data: { plan } });
      if ("error" in r) throw new Error(r.error);
      if ("needCredits" in r) { toast.error(`Not enough credits yet — add a $${yearly ? 50 : 10} pack first.`); q.refetch(); return; }
      toast.success(`Welcome, member. $${usd} of credits taken for this ${yearly ? "year" : "month"}.`);
      onDone();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't start membership"); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-4 text-sm">
      <p>The {yearly ? "Yearly" : "Monthly"} plan is <b>${usd} every {yearly ? "year" : "30 days"}</b>, taken from your credits — about <b>{txc.toFixed(2)} TXC</b> at today's price. Cancel any time; you keep it until the period ends. If your credits run short at renewal, you simply drop back to Free.</p>
      <p>You have <b>{available.toFixed(2)} TXC</b> available.</p>
      {enough ? <Button disabled={busy} onClick={() => void go()}>{busy ? "Starting…" : `Start ${yearly ? "Yearly" : "Monthly"} from my credits`}</Button> : (
        <>
          <p className="font-medium">First, add a ${yearly ? 50 : 10} pack of credits{yearly ? " (two of these cover the year)" : ""}. Once it lands, come back and press Start.</p>
          <UsageCheckout priceId={pack} returnPath={`${returnPath}${returnPath.includes("?") ? "&" : "?"}topup=success`} />
        </>
      )}
    </div>
  );
}
