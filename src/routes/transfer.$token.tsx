import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { Brand } from "@/components/app/Brand";
import { Footer } from "@/components/app/Footer";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { acceptTransfer, getTransfer } from "@/lib/share.functions";

export const Route = createFileRoute("/transfer/$token")({ staticData: { sitemap: false },
  loader: async ({ params }) => {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(params.token)) throw notFound();
    const r = await getTransfer({ data: { token: params.token } });
    if (!r) throw notFound();
    return r;
  },
  head: () => ({ meta: [
    { title: "Accept a home hand-over — Castle Keeper" },
    { name: "description", content: "The previous owner is handing you this home's maintenance records." },
    { property: "og:title", content: "Accept a home hand-over — Castle Keeper" },
    { property: "og:description", content: "Take over a home's maintenance plan and records." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  notFoundComponent: () => <div className="grid min-h-screen place-items-center p-8 text-center"><p className="font-display text-3xl">That hand-over link doesn't exist.</p></div>,
  component: Transfer,
});

function Transfer() {
  const t = Route.useLoaderData();
  const { token } = Route.useParams();
  const accept = useServerFn(acceptTransfer);
  const navigate = useNavigate();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session)); }, []);

  async function go() {
    setBusy(true); setErr(null);
    try {
      const r = await accept({ data: { token } });
      if (!r.ok) { setErr(r.error); return; }
      try { localStorage.removeItem("ck_pending_transfer"); } catch { /* ignore */ }
      navigate({ to: "/homes/$homeId", params: { homeId: r.homeId } });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  function signIn() { try { localStorage.setItem("ck_pending_transfer", token); } catch { /* ignore */ } }

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <div className="flex justify-center"><Brand /></div>
        <KeyRound className="mx-auto mt-8 h-10 w-10 text-primary" />
        <h1 className="mt-4 font-display text-4xl">The keys to {t.address || "a castle"}</h1>
        {t.state === "open" ? <>
          <p className="mt-3 text-muted-foreground">The previous keeper is handing you this home's upkeep plan, equipment list and {t.records} maintenance record{t.records === 1 ? "" : "s"}. Records keep their original dates and fingerprints and can't be changed. Link good until {new Date(t.expiresAt).toLocaleDateString()}.</p>
          {signedIn === null ? <Loader2 className="mx-auto mt-6 h-5 w-5 animate-spin" />
            : signedIn ? <Button className="mt-6" size="lg" onClick={go} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Accept the keys</Button>
            : <Button asChild className="mt-6" size="lg" onClick={signIn}><Link to="/auth">Sign in to accept</Link></Button>}
          {err && <p className="mt-4 text-sm text-destructive">{err}</p>}
        </> : <p className="mt-3 text-muted-foreground">This hand-over link has {t.state === "accepted" ? "already been used" : t.state === "cancelled" ? "been cancelled by the owner" : "expired"}. Ask the previous owner for a fresh one.</p>}
      </main>
      <Footer />
    </div>
  );
}
