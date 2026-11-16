import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { getHousehold, createHouseholdInvite, removeHouseholdAccess } from "@/lib/household.functions";
import { householdInviteLive } from "@/lib/household-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export function useHousehold(homeId: string) {
  const get = useServerFn(getHousehold);
  return useQuery({ queryKey: ["household", homeId], queryFn: () => get({ data: { homeId } }), refetchInterval: 15000 });
}
export function HouseholdPanel({ homeId }: { homeId: string }) {
  const household = useHousehold(homeId);
  const create = useServerFn(createHouseholdInvite);
  const remove = useServerFn(removeHouseholdAccess);
  const qc = useQueryClient();
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  async function invite(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { const r = await create({ data: { homeId, label } }); setUrl(`${window.location.origin}/household/${r.token}`); await qc.invalidateQueries({ queryKey: ["household", homeId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't invite."); } finally { setBusy(false); }
  }
  async function revoke(input: { userId?: string; inviteId?: string }) {
    if (!window.confirm("Remove this household access or invitation?")) return;
    try { await remove({ data: { homeId, ...input } }); await qc.invalidateQueries(); toast.success("Access removed."); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't remove access."); }
  }
  return <section><h2 className="text-2xl font-semibold">Keep the castle together</h2><p className="mt-2 max-w-2xl text-muted-foreground">Household members can see all home paperwork, assign tasks and log work. Ownership, plan changes, invitations and sale handovers remain with the owner. Each person's wallet stays private; uploads use the uploader's credits.</p>
    {household.isError && <p className="mt-4 text-destructive">Couldn't load household access. Please refresh.</p>}
    <ul className="mt-6 divide-y border-y">{household.data?.people.map((p) => <li key={p.user_id} className="flex items-center justify-between gap-3 py-3"><span>{p.label}{p.user_id === household.data?.userId ? " (you)" : ""}</span>{household.data?.owner && p.label !== "Owner" && <Button variant="ghost" size="icon" aria-label={`Remove ${p.label}`} title={`Remove ${p.label}`} onClick={() => revoke({ userId: p.user_id })}><X className="h-4 w-4" /></Button>}</li>)}</ul>
    {household.data?.owner && <><form onSubmit={invite} className="mt-6 flex flex-col gap-3 sm:flex-row"><Input aria-label="Household member name" placeholder="Partner's name" required maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} /><Button disabled={busy}><UserPlus className="h-4 w-4" />Create invitation</Button></form><p className="mt-2 text-sm text-muted-foreground">One-use link, valid for 14 days. Send it privately to your partner; they sign in with their own HME profile.</p>{url && <div className="mt-4 flex gap-2"><Input aria-label="Household invitation link" readOnly value={url} /><Button size="icon" aria-label="Copy household invitation" title="Copy household invitation" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Invitation copied."))}><Copy className="h-4 w-4" /></Button></div>}<ul className="mt-5 divide-y">{household.data.invites.filter((i) => householdInviteLive(i)).map((i) => <li key={i.id} className="flex items-center justify-between gap-3 py-3"><span>Pending: {i.label} · expires {i.expires_at.slice(0,10)}</span><Button variant="ghost" size="icon" aria-label={`Cancel invitation for ${i.label}`} title="Cancel invitation" onClick={() => revoke({ inviteId: i.id })}><X className="h-4 w-4" /></Button></li>)}</ul></>}
  </section>;
}