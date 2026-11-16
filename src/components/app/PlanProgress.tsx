import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";

// Paced narration of buildPlan's real steps (the server does them in this order).
// Timing is an estimate: the single server call doesn't report progress mid-flight.
const STEPS: { at: number; title: string; detail: string }[] = [
  { at: 0, title: "Checking your credit balance", detail: "Making sure there's enough TXC for the planning." },
  { at: 2, title: "Gathering your castle's file", detail: "Loading the address, survey facts, climate and soil notes." },
  { at: 5, title: "Reading your parts list", detail: "Every system you left switched on, with its details." },
  { at: 8, title: "Thinking like a warranty adjuster", detail: "Flagging the tasks warranty contracts commonly demand proof of — HVAC service, filters, water heater flush, leak checks." },
  { at: 14, title: "Writing the upkeep tasks", detail: "One to three tasks per system: what to do, how to do it, and how long it takes." },
  { at: 24, title: "Setting the calendar", detail: "Spacing tasks sensibly from today, matched to the seasons and your local climate." },
  { at: 34, title: "Clearing the old plan", detail: "Removing stale tasks so nothing is duplicated (lease duties stay put)." },
  { at: 37, title: "Saving your plan", detail: "Storing the new schedule to your account." },
];

export function PlanProgress({ count }: { count: number }) {
  const [t, setT] = useState(0);
  useEffect(() => { const s = Date.now(); const i = setInterval(() => setT((Date.now() - s) / 1000), 250); return () => clearInterval(i); }, []);
  const cur = STEPS.reduce((a, s, i) => (t >= s.at ? i : a), 0);
  return (
    <div className="mb-6 rounded-lg border bg-card p-5 shadow-card" aria-live="polite">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-medium">Building your upkeep plan for <span className="text-primary">{count} parts</span></p>
        <span className="font-mono text-sm text-muted-foreground">{Math.floor(t / 60)}:{String(Math.floor(t % 60)).padStart(2, "0")} elapsed</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Usually under a minute. Please keep this page open.</p>
      <ol className="mt-4 space-y-3">
        {STEPS.map((s, i) => i > cur ? (
          <li key={s.title} className="flex gap-3 text-sm text-muted-foreground/60"><span className="mt-0.5 h-4 w-4 rounded-full border" />{s.title}</li>
        ) : (
          <li key={s.title} className="flex gap-3 text-sm">
            {i < cur ? <Check className="mt-0.5 h-4 w-4 text-primary" /> : <Loader2 className="mt-0.5 h-4 w-4 animate-spin text-accent" />}
            <div><p className={i === cur ? "font-medium" : ""}>{s.title}</p>{i === cur && <p className="text-muted-foreground">{s.detail}</p>}</div>
          </li>))}
      </ol>
      {t > 60 && <p className="mt-4 text-sm text-muted-foreground">Taking longer than usual — the planner is being thorough. Still working…</p>}
    </div>
  );
}
