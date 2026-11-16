import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";

export function PricingCards() {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {PLANS.map((p) => {
        const featured = p.id === "member_yearly";
        return (
          <div key={p.id} className={`flex flex-col rounded-lg border bg-card p-6 shadow-card ${featured ? "border-accent ring-2 ring-accent" : ""}`}>
            <div className="flex items-center justify-between"><h3 className="text-lg font-semibold">{p.name}</h3>{featured && <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">Best value</span>}</div>
            <div className="mt-2 text-4xl font-bold">{p.price}<span className="text-base font-normal text-muted-foreground">{p.per}</span></div>
            <p className="mt-1 text-sm text-muted-foreground">{p.blurb}</p>
            <ul className="mt-5 flex-1 space-y-2 text-sm">
              {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{f}</li>)}
              <li className="flex gap-2 font-medium"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />{p.payg}</li>
            </ul>
            <Button asChild className="mt-6" variant={featured ? "default" : "outline"}><Link to="/auth">{p.id === "free" ? "Start free" : `Choose ${p.name}`}</Link></Button>
          </div>
        );
      })}
    </div>
  );
}
