import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";

// Paced narration of the address survey's real steps (the server does them in this order).
// Timing is an estimate: the single server call doesn't report progress mid-flight.
const STEPS: { at: number; title: string; detail: string }[] = [
  { at: 0, title: "Checking your credit balance", detail: "Making sure there's enough TXC for the research." },
  { at: 2, title: "Searching public listings", detail: "Looking for the property on real-estate sites and county records." },
  { at: 10, title: "Reading the listing details", detail: "Year built, square footage, bedrooms, baths, stories, lot size." },
  { at: 18, title: "Identifying the big systems", detail: "Roof type and age, foundation, HVAC units and fuel, water heater." },
  { at: 26, title: "Checking water and waste", detail: "City water or well? Sewer or septic? Sprinklers, pool or spa?" },
  { at: 34, title: "Studying local climate and soil", detail: "Freeze, hail, heat, expansive clay, termites, storm risk for the area." },
  { at: 44, title: "Building the castle profile", detail: "Turning the research into a clean list of facts with sources." },
  { at: 54, title: "Listing parts that need upkeep", detail: "Picking 15–30 maintainable parts and marking which are confirmed." },
  { at: 66, title: "Saving your castle", detail: "Storing the profile and parts list to your account." },
];

export function SurveyProgress({ address }: { address: string }) {
  const [t, setT] = useState(0);
  useEffect(() => { const s = Date.now(); const i = setInterval(() => setT((Date.now() - s) / 1000), 250); return () => clearInterval(i); }, []);
  const cur = STEPS.reduce((a, s, i) => (t >= s.at ? i : a), 0);
  return (
    <div className="mt-6 rounded-lg border bg-card p-5 shadow-card" aria-live="polite">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-medium">Surveying <span className="text-primary">{address}</span></p>
        <span className="font-mono text-sm text-muted-foreground">{Math.floor(t / 60)}:{String(Math.floor(t % 60)).padStart(2, "0")} elapsed</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Usually 1–2 minutes. Please keep this page open.</p>
      <ol className="mt-4 space-y-3">
        {STEPS.map((s, i) => i > cur ? (
          <li key={s.title} className="flex gap-3 text-sm text-muted-foreground/60"><span className="mt-0.5 h-4 w-4 rounded-full border" />{s.title}</li>
        ) : (
          <li key={s.title} className="flex gap-3 text-sm">
            {i < cur ? <Check className="mt-0.5 h-4 w-4 text-primary" /> : <Loader2 className="mt-0.5 h-4 w-4 animate-spin text-accent" />}
            <div><p className={i === cur ? "font-medium" : ""}>{s.title}</p>{i === cur && <p className="text-muted-foreground">{s.detail}</p>}</div>
          </li>))}
      </ol>
      {t > 90 && <p className="mt-4 text-sm text-muted-foreground">Taking longer than usual — some listings are slow to load. Still working…</p>}
    </div>
  );
}
