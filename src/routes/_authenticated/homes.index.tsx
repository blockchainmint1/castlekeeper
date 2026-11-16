import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Home, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { analyzeAddress } from "@/lib/home.functions";
import { Button } from "@/components/ui/button";
import { SurveyProgress } from "@/components/app/SurveyProgress";
import { PlanPicker } from "@/components/app/PlanPicker";
import { AddressAutocomplete } from "@/components/app/AddressAutocomplete";

export const Route = createFileRoute("/_authenticated/homes/")({ staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "My homes — Castle Keeper" }, { name: "description", content: "Your homes and their upkeep plans." }, { property: "og:title", content: "My homes — Castle Keeper" }, { property: "og:description", content: "Your homes and their upkeep plans." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Homes,
});

function Homes() {
  const nav = useNavigate();
  const analyze = useServerFn(analyzeAddress);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPlans, setShowPlans] = useState(false);
  useEffect(() => { setShowPlans(localStorage.getItem("ck_plan_prompt_done") !== "1"); }, []);
  const skipPlans = () => { localStorage.setItem("ck_plan_prompt_done", "1"); setShowPlans(false); };
  const [occupancy, setOccupancy] = useState<"own" | "rent">("own");
  const homes = useQuery({ queryKey: ["homes"], queryFn: async () => (await supabase.from("homes").select("id,address,created_at,user_id").order("created_at", { ascending: false })).data ?? [] });
  const allowance = useQuery({ queryKey: ["property-allowance"], refetchInterval: 10_000, queryFn: async () => { const { data, error } = await supabase.rpc("my_property_allowance"); if (error) throw error; return data?.[0] ?? null; } });
  const quota = allowance.data;
  const full = !!quota && quota.property_limit !== null && quota.property_count >= quota.property_limit;
  const plansAtBottom = !showPlans || !!quota && (quota.property_count > 0 || quota.property_limit !== 1);

  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const { id } = await analyze({ data: { address, occupancy } });
      nav({ to: "/homes/$homeId", params: { homeId: id } });
    } catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't look up that address."); }
    finally { setBusy(false); }
  }
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <section className="mb-10">
        <h1 className="text-3xl font-bold">Your realm</h1>
        {quota && <p className="mt-2 text-sm text-muted-foreground">{quota.property_count} {quota.property_count === 1 ? "property" : "properties"} · {quota.property_limit === null ? "Unlimited property allowance" : `${quota.property_limit} allowed on your plan`}</p>}
        <div className="mt-4 grid gap-3">
          {homes.data?.length === 0 && <p className="text-muted-foreground">No homes yet.</p>}
          {homes.data?.map((h) => (
            <Link key={h.id} to="/homes/$homeId" params={{ homeId: h.id }} className="flex items-center gap-3 rounded-lg border bg-card p-4 shadow-card hover:border-primary">
              <Home className="h-5 w-5 shrink-0 text-accent" /><span className="min-w-0 break-words font-medium">{h.address}</span>
            </Link>
          ))}
        </div>
      </section>
      {!plansAtBottom && (
        <div className="mb-10">
          <h2 className="text-3xl font-bold">Welcome to the realm</h2>
          <p className="mb-4 mt-1 text-muted-foreground">Pick a plan, then <Link to="/wallet" className="underline">add some credits</Link> so the Keeper can get to work. You can change this any time from your treasury.</p>
          <PlanPicker returnPath="/homes" onSkip={skipPlans} />
        </div>
      )}
      <h2 className="text-4xl font-bold">Claim your castle</h2>
      <p className="mt-2 text-muted-foreground">We'll look up the listing and local conditions, then suggest what needs looking after.</p>
      {full && <p className="mt-4 text-sm text-primary">Your property allowance is full. Your existing homes stay available. <Link to="/wallet" className="font-semibold underline">Upgrade your plan</Link> to add another castle.</p>}
      {allowance.isError && <p className="mt-4 text-sm text-destructive">Couldn't check your allowance. Please refresh before adding a home.</p>}
      <div className="mt-6 inline-flex rounded-lg border bg-card p-1" role="radiogroup" aria-label="Own or rent">
        {(["own", "rent"] as const).map((o) => (
          <button key={o} type="button" role="radio" aria-checked={occupancy === o} onClick={() => setOccupancy(o)}
            className={`rounded-md px-4 py-2 text-sm font-medium ${occupancy === o ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {o === "own" ? "I own it" : "I'm renting"}</button>))}
      </div>
      {occupancy === "rent" && <p className="mt-3 text-sm text-muted-foreground">Next you'll upload your lease — we'll spell out exactly what's on you, so you don't end up in default or footing a costly repair bill.</p>}
      <form onSubmit={go} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <AddressAutocomplete value={address} onChange={setAddress} />
        <Button size="lg" disabled={busy || full || !quota} className="h-11">{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Surveying…</> : "Survey my castle"}</Button>
      </form>
      {busy && <SurveyProgress address={address} />}
      {plansAtBottom && <div className="mt-12"><PlanPicker returnPath="/homes" /></div>}
    </main>
  );
}
