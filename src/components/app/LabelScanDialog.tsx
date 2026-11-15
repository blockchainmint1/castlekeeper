import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Camera, Loader2 } from "lucide-react";
import { scanLabel, type LabelScan } from "@/lib/home.functions";
import { supabase } from "@/integrations/supabase/client";
import { uploadHelperPhoto } from "./upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type ItemLite = { id: string; name: string; brand: string | null; model: string | null; serial: string | null; manufactured: string | null; specs: string | null };
const FIELDS = [["brand", "Brand"], ["model", "Model number"], ["serial", "Serial number"], ["manufactured", "Made"], ["specs", "Specs"]] as const;

export function LabelScanDialog({ item, homeId, onClose }: { item: ItemLite | null; homeId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const scan = useServerFn(scanLabel);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LabelScan | null>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  const open = !!item;
  const cur = (k: string) => vals[k] ?? ((item?.[k as keyof ItemLite] as string | null) ?? "");

  async function onFile(f: File | undefined) {
    if (!f || !item) return;
    setBusy(true); setResult(null);
    try {
      const imagePath = await uploadHelperPhoto(f, "labels");
      const r = await scan({ data: { itemId: item.id, imagePath } });
      setResult(r);
      setVals(Object.fromEntries(FIELDS.map(([k]) => [k, (r[k] ?? (item[k] as string | null)) ?? ""])));
      qc.invalidateQueries({ queryKey: ["items", homeId] });
      if (!r.readable) toast.message("Couldn't make out the label. Try closer, with less glare.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't read that"); } finally { setBusy(false); }
  }
  async function save() {
    if (!item) return;
    const patch = Object.fromEntries(FIELDS.map(([k]) => [k, cur(k).trim() || null])) as Partial<Record<(typeof FIELDS)[number][0], string | null>>;
    const { error } = await supabase.from("home_items").update(patch).eq("id", item.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["items", homeId] });
    toast.success("Duly noted in the castle ledger.");
    close();
  }
  function close() { setResult(null); setVals({}); onClose(); }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Equipment details: {item?.name}</DialogTitle>
          <DialogDescription>Snap the label (usually a metal or sticker plate on the side or inside the panel door). We'll read the brand, model and serial number for you.</DialogDescription>
        </DialogHeader>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed p-5 text-sm text-primary">
          {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Reading the label…</> : <><Camera className="h-4 w-4" /> Snap or upload label photo</>}
          <input type="file" accept="image/*" capture="environment" className="hidden" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {result?.notes && <p className="text-sm italic text-muted-foreground">{result.notes}</p>}
        {result?.questions.length ? <div className="rounded-md bg-muted p-3 text-sm"><div className="mb-1 font-medium">A few questions to fill the gaps:</div><ul className="list-disc pl-5">{result.questions.map((q) => <li key={q}>{q}</li>)}</ul><p className="mt-1 text-xs text-muted-foreground">Answer by editing below, or snap another label.</p></div> : null}
        <div className="grid gap-3">
          {FIELDS.map(([k, l]) => <div key={k} className="grid gap-1"><Label htmlFor={`f-${k}`}>{l}</Label><Input id={`f-${k}`} value={cur(k)} onChange={(e) => setVals((v) => ({ ...v, [k]: e.target.value }))} /></div>)}
        </div>
        <p className="text-xs text-muted-foreground">Check the numbers against the label before relying on them for parts or warranty claims.</p>
        <Button onClick={save}>Save details</Button>
      </DialogContent>
    </Dialog>
  );
}
