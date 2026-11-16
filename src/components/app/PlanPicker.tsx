import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UsageCheckout } from "@/components/app/UsageCheckout";
import { getMyMembership } from "@/lib/billing.functions";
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

  async function manage() {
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
          <button className="underline" onClick={() => void manage()}>Manage or cancel</button> (you keep access until the period ends).
        </p>
      )}
      <Dialog open={buying !== null} onOpenChange={(o) => { if (!o) setBuying(null); }}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader><DialogTitle>Castle Keeper membership</DialogTitle></DialogHeader>
          {buying && <UsageCheckout key={buying} priceId={buying} returnPath={`${returnPath}${returnPath.includes("?") ? "&" : "?"}member=success`} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}
