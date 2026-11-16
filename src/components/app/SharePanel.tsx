import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, KeyRound, Link2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { cancelTransfer, createShare, createTransfer, listShares, revokeShare } from "@/lib/share.functions";
import { shareIsLive, transferState } from "@/lib/share-rules";

const copy = (url: string) => navigator.clipboard.writeText(url).then(() => toast.success("Link copied"));

export function SharePanel({ homeId }: { homeId: string }) {
  const qc = useQueryClient();
  const list = useServerFn(listShares), mk = useServerFn(createShare), rv = useServerFn(revokeShare);
  const mkT = useServerFn(createTransfer), cT = useServerFn(cancelTransfer);
  const q = useQuery({ queryKey: ["shares", homeId], queryFn: () => list({ data: { homeId } }) });
  const [label, setLabel] = useState("");
  const [days, setDays] = useState("90");
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["shares", homeId] });
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  async function share() {
    setBusy(true);
    try { const r = await mk({ data: { homeId, label: label || undefined, days: Number(days) || 0 } }); await copy(`${origin}/share/${r.token}`); setLabel(""); refresh(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  async function transfer() {
    try { const r = await mkT({ data: { homeId } }); await copy(`${origin}/transfer/${r.token}`); refresh(); }
    catch (e) { toast.error((e as Error).message); }
  }
  const live = (q.data?.shares ?? []).filter((s) => shareIsLive(s));
  const openT = (q.data?.transfers ?? []).find((t) => transferState(t) === "open");

  return (
    <div className="mb-6 grid gap-4 md:grid-cols-2">
      <section className="rounded-lg border bg-card p-5 shadow-card">
        <h3 className="flex items-center gap-2 font-semibold"><Link2 className="h-4 w-4 text-primary" /> Share with your warranty company</h3>
        <p className="mt-1 text-sm text-muted-foreground">A view-only link to your plan, records, photos and fingerprints. They can't change a thing. Switch it off any time.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Input className="min-w-40 flex-1" placeholder="Who's it for? (e.g. American Home Shield)" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} />
          <select className="rounded-md border bg-background px-2 text-sm" value={days} onChange={(e) => setDays(e.target.value)} aria-label="Link lasts">
            <option value="30">30 days</option><option value="90">90 days</option><option value="365">1 year</option><option value="0">No end date</option>
          </select>
          <Button onClick={share} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />} Create & copy link</Button>
        </div>
        {live.length > 0 && <ul className="mt-4 space-y-2 text-sm">{live.map((s) => (
          <li key={s.id} className="flex items-center gap-2 rounded border px-3 py-2">
            <span className="flex-1 truncate">{s.label || "Shared link"} <span className="text-muted-foreground">· {s.expires_at ? `until ${new Date(s.expires_at).toLocaleDateString()}` : "no end date"}</span></span>
            <Button size="sm" variant="ghost" onClick={() => copy(`${origin}/share/${s.token}`)} aria-label="Copy link"><Copy className="h-4 w-4" /></Button>
            <Button size="sm" variant="ghost" onClick={async () => { await rv({ data: { id: s.id } }); refresh(); toast.success("Link switched off"); }} aria-label="Switch off link"><XCircle className="h-4 w-4" /></Button>
          </li>))}</ul>}
      </section>
      <section className="rounded-lg border bg-card p-5 shadow-card">
        <h3 className="flex items-center gap-2 font-semibold"><KeyRound className="h-4 w-4 text-primary" /> Selling? Hand over the keys</h3>
        <p className="mt-1 text-sm text-muted-foreground">Send the buyer a one-time link. When they accept, the castle — plan, parts and every maintenance record — moves to their account and leaves yours. Your AI chats and lease stay private and are not passed on.</p>
        {openT ? (
          <div className="mt-3 space-y-2 text-sm">
            <p>Hand-over link waiting, good until {new Date(openT.expires_at).toLocaleDateString()}.</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => copy(`${origin}/transfer/${openT.token}`)}><Copy className="h-4 w-4" /> Copy link</Button>
              <Button size="sm" variant="ghost" onClick={async () => { await cT({ data: { id: openT.id } }); refresh(); }}>Cancel hand-over</Button>
            </div>
          </div>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger asChild><Button className="mt-3" variant="outline"><KeyRound className="h-4 w-4" /> Transfer this home</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>Hand this castle to a new keeper?</AlertDialogTitle>
                <AlertDialogDescription>We'll copy a one-time link (good for 14 days). Once the buyer accepts, you lose access to this home. Make a share link or print the proof report first if you want your own copy.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Not yet</AlertDialogCancel><AlertDialogAction onClick={transfer}>Create hand-over link</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </section>
    </div>
  );
}
