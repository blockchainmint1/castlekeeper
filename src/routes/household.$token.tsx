import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { acceptHouseholdInvite } from "@/lib/household.functions";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/household/$token")({ staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Join a household — Castle Keeper" }, { name: "description", content: "Accept a private invitation to maintain a home together." }, { property: "og:title", content: "Join a household — Castle Keeper" }, { property: "og:description", content: "Keep the castle together with shared maintenance and paperwork." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex,nofollow" }] }), component: HouseholdInvite });
function HouseholdInvite() {
  const { token } = Route.useParams(); const nav = useNavigate(); const accept = useServerFn(acceptHouseholdInvite);
  const [signed, setSigned] = useState<boolean | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setSigned(!!data.user)); }, []);
  async function join() { setBusy(true); try { const r = await accept({ data: { token } }); localStorage.removeItem("ck_pending_household"); nav({ to: "/homes/$homeId", params: { homeId: r.homeId } }); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't accept invitation."); } finally { setBusy(false); } }
  return <main className="mx-auto max-w-xl px-6 py-16"><Users className="h-10 w-10 text-accent" /><h1 className="mt-4 text-3xl font-bold">Keep the castle together</h1><p className="mt-4 text-muted-foreground">Accepting gives you access to this home's tasks, maintenance records, contracts, file cabinet and lease. You can assign tasks and record work without taking ownership. The owner's wallet and account remain private.</p>{signed === null ? <p className="mt-6">Checking sign-in…</p> : signed ? <Button disabled={busy} className="mt-6" onClick={join}>{busy ? "Joining…" : "Accept household invitation"}</Button> : <Button asChild className="mt-6" onClick={() => localStorage.setItem("ck_pending_household", token)}><Link to="/auth">Sign in to join</Link></Button>}</main>;
}