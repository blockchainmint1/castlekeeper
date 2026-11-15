import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Home, Loader2, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { analyzeAddress } from "@/lib/home.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/homes/")({
  head: () => ({ meta: [{ title: "My homes — Castle Keeper" }, { name: "description", content: "Your homes and their upkeep plans." }, { property: "og:title", content: "My homes — Castle Keeper" }, { property: "og:description", content: "Your homes and their upkeep plans." }] }),
  component: Homes,
});

function Homes() {
  const nav = useNavigate();
  const analyze = useServerFn(analyzeAddress);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const homes = useQuery({ queryKey: ["homes"], queryFn: async () => (await supabase.from("homes").select("id,address,created_at").order("created_at", { ascending: false })).data ?? [] });

  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const { id } = await analyze({ data: { address } });
      nav({ to: "/homes/$homeId", params: { homeId: id } });
    } catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't look up that address."); }
    finally { setBusy(false); }
  }
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-4xl font-bold">Claim your castle</h1>
      <p className="mt-2 text-muted-foreground">We'll look up the listing and local conditions, then suggest what needs looking after.</p>
      <form onSubmit={go} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input className="h-11 pl-9" placeholder="11588 Wild Rose Lane, Anna TX 75409" value={address} onChange={(e) => setAddress(e.target.value)} required /></div>
        <Button size="lg" disabled={busy} className="h-11">{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Researching… (~1 min)</> : "Survey my castle"}</Button>
      </form>
      <h2 className="mt-14 text-2xl font-bold">Your realm</h2>
      <div className="mt-4 grid gap-3">
        {homes.data?.length === 0 && <p className="text-muted-foreground">No homes yet.</p>}
        {homes.data?.map((h) => (
          <Link key={h.id} to="/homes/$homeId" params={{ homeId: h.id }} className="flex items-center gap-3 rounded-lg border bg-card p-4 shadow-card hover:border-primary">
            <Home className="h-5 w-5 text-accent" /><span className="font-medium">{h.address}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
