import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ExternalLink, Link2, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { linkFFAsset, refreshSeals, sealMedia } from "@/lib/ff.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function useSeals(homeId: string) {
  return useQuery({ queryKey: ["seals", homeId], queryFn: async () => (await supabase.from("ff_seals").select("*").eq("home_id", homeId)).data ?? [] });
}

export function FFPanel({ homeId, assetId, publicUrl }: { homeId: string; assetId: string | null; publicUrl: string | null }) {
  const qc = useQueryClient();
  const link = useServerFn(linkFFAsset);
  const refresh = useServerFn(refreshSeals);
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async (existing?: string) => {
    setBusy(true);
    try { await link({ data: { homeId, ...(existing ? { assetId: existing } : {}) } }); toast.success("Record book linked to File Fingerprint."); qc.invalidateQueries({ queryKey: ["home", homeId] }); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  if (assetId) return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4 shadow-card">
      <ShieldCheck className="h-5 w-5 text-primary" />
      <span className="flex-1 text-sm">Linked to File Fingerprint record book <span className="font-mono">{assetId}</span>.</span>
      {publicUrl && <a className="inline-flex items-center gap-1 text-sm text-primary underline" href={publicUrl} target="_blank" rel="noreferrer">Open <ExternalLink className="h-3 w-3" /></a>}
      <Button size="sm" variant="outline" onClick={async () => { await refresh({ data: { homeId } }).catch((e) => toast.error((e as Error).message)); qc.invalidateQueries({ queryKey: ["seals", homeId] }); }}><RefreshCw className="h-4 w-4" /> Check seals</Button>
    </div>
  );
  return (
    <div className="mb-4 rounded-lg border bg-card p-4 shadow-card">
      <p className="mb-3 text-sm">Seal this home's proof on the blockchain with <strong>File Fingerprint</strong>. Needs an honest.money sign-in; File Fingerprint fuel pays for each seal.</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={busy} onClick={() => go()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />} Create record book</Button>
        <Input className="h-9 w-56" placeholder="…or paste an existing asset ID" value={paste} onChange={(e) => setPaste(e.target.value)} />
        <Button size="sm" variant="outline" disabled={busy || !paste.trim()} onClick={() => go(paste.trim())}>Link it</Button>
      </div>
    </div>
  );
}

export function SealButton({ mediaId, homeId, seal, linked }: { mediaId: string; homeId: string; seal?: { status: string; public_url: string | null } | undefined; linked: boolean }) {
  const qc = useQueryClient();
  const send = useServerFn(sealMedia);
  const [busy, setBusy] = useState(false);
  if (seal?.status === "stamped") return <a href={seal.public_url ?? "#"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary underline"><ShieldCheck className="h-3 w-3" /> Sealed on chain</a>;
  if (seal) return <span className="text-xs text-muted-foreground">{seal.status === "failed" ? "Seal failed — File Fingerprint is retrying" : "Sealing…"}</span>;
  if (!linked) return null;
  return <Button size="sm" variant="ghost" className="h-7 text-xs" disabled={busy} onClick={async () => {
    setBusy(true);
    try { await send({ data: { mediaId } }); toast.success("Sent to File Fingerprint."); qc.invalidateQueries({ queryKey: ["seals", homeId] }); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }}>{busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />} Seal on chain</Button>;
}
