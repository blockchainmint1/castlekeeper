import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Camera, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { chargeMediaStorage } from "@/lib/billing.functions";
import { sha256File } from "@/lib/fingerprint";
import { nextDueAfter } from "@/lib/schedule";
import { todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export type TaskLite = { id: string; title: string; frequency_months: number } | null;

export function LogDialog({ open, onOpenChange, homeId, task }: { open: boolean; onOpenChange: (o: boolean) => void; homeId: string; task: TaskLite }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [by, setBy] = useState("");
  const [date, setDate] = useState(todayISO());
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user!.id;
      const { data: entry, error } = await supabase.from("log_entries").insert({
        home_id: homeId, task_id: task?.id ?? null, title: task?.title ?? title, notes: notes || null, performed_by: by || null, performed_on: date, user_id: uid,
      }).select("id").single();
      if (error) throw error;
      for (const f of files) {
        const sha = await sha256File(f);
        const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
        const path = `${uid}/${entry.id}/${sha.slice(0, 16)}-${safe}`;
        const up = await supabase.storage.from("maintenance-media").upload(path, f, { contentType: f.type });
        if (up.error) throw up.error;
        const m = await supabase.from("log_media").insert({ entry_id: entry.id, path, mime: f.type || "application/octet-stream", size_bytes: f.size, sha256: sha, user_id: uid }).select("id").single();
        if (m.error) throw m.error;
        await chargeMediaStorage({ data: { mediaId: m.data.id } }).catch(() => {});
      }
      if (task) await supabase.from("tasks").update({ last_done: date, next_due: nextDueAfter(date, task.frequency_months) }).eq("id", task.id);
      toast.success("Logged — this record is now permanent.");
      qc.invalidateQueries(); onOpenChange(false);
      setTitle(""); setNotes(""); setBy(""); setFiles([]);
    } catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't save."); }
    finally { setBusy(false); }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{task ? `Log: ${task.title}` : "Log maintenance"}</DialogTitle>
          <DialogDescription>Saved records can't be edited or deleted, so warranty companies can trust them.</DialogDescription></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          {!task && <div><Label>What was done</Label><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></div>}
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Date done</Label><Input type="date" required max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div><Label>Done by</Label><Input placeholder="Me / company name" value={by} onChange={(e) => setBy(e.target.value)} /></div>
          </div>
          <div><Label>Notes</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Filter size, readings, invoice #…" /></div>
          <div><Label className="flex items-center gap-2"><Camera className="h-4 w-4" /> Photos or video</Label>
            <Input type="file" multiple accept="image/*,video/*" capture="environment" onChange={(e) => setFiles([...(e.target.files ?? [])])} />
            {files.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{files.length} file(s) — each gets a SHA-256 fingerprint</p>}</div>
          <Button className="w-full" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save permanent record"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
