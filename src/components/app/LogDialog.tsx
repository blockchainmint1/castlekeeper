import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Camera, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { chargeMediaStorage } from "@/lib/billing.functions";
import { sha256File } from "@/lib/fingerprint";
import { recordCompletesTask, taskRecordTitle, type TaskRecordMode } from "@/lib/task-records";
import { todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DOCUMENT_ACCEPT, DOCUMENT_CATEGORIES, DOCUMENT_PREFIX, PROVIDER_SERVICES, isCabinetFile } from "@/lib/document-records";

export type TaskLite = { id: string; title: string; frequency_months: number } | null;

export function LogDialog({ open, onOpenChange, homeId, task, mode = "done", serviceSystems, documentMode = false, providerMode = false, warrantyMode = false }: { open: boolean; onOpenChange: (o: boolean) => void; homeId: string; task: TaskLite; mode?: TaskRecordMode; serviceSystems?: { id: string; name: string }[]; documentMode?: boolean; providerMode?: boolean; warrantyMode?: boolean }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [by, setBy] = useState("");
  const [date, setDate] = useState(todayISO());
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [system, setSystem] = useState("");
  const [otherSystem, setOtherSystem] = useState("");
  const [status, setStatus] = useState("Repaired");
  const [invoice, setInvoice] = useState("");
  const [cost, setCost] = useState("");
  const [category, setCategory] = useState<string>(warrantyMode ? "Warranties" : providerMode ? "Contracts & providers" : "Other");
  const [providerService, setProviderService] = useState<string>("Pest control");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [account, setAccount] = useState("");
  const [starts, setStarts] = useState("");
  const [renews, setRenews] = useState("");
  const [terms, setTerms] = useState("");
  const [coverage, setCoverage] = useState("");
  const [exclusions, setExclusions] = useState("");
  const service = serviceSystems !== undefined;
  const systemName = system === "other" ? otherSystem.trim() : serviceSystems?.find((s) => s.id === system)?.name;
  const completing = !service && !documentMode && recordCompletesTask(mode);
  const actionName = { done: "Log", skip: "Skip", note: "Add note", media: "Add photos/video" }[mode];

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Please sign in again before saving.");
      const uid = u.user.id;
      if (documentMode && (!title.trim() || (!providerMode && !warrantyMode && !files.length))) throw new Error(warrantyMode ? "Add a warranty company or warranty title." : providerMode ? "Add the provider's name." : "Add a document title and choose at least one file.");
      if (documentMode && files.some((f) => !isCabinetFile(f.name))) throw new Error("Choose a PDF, photo, office document, text file or ZIP archive.");
      if (service && (!systemName || !title.trim() || !notes.trim())) throw new Error("Choose a system and describe the issue and service details.");
      if (service && files.some((file) => !file.type.startsWith("image/") && !file.type.startsWith("video/") && file.type !== "application/pdf")) throw new Error("Please use photos, videos or PDF receipts.");
      if ((mode === "skip" || mode === "note") && !notes.trim()) throw new Error("Please add a note before saving.");
      if (mode === "media" && !files.length) throw new Error("Please choose a photo or video.");
      const providerNotes = warrantyMode ? [["Phone", phone], ["Email", email], ["Policy / contract #", account], ["Coverage starts", starts], ["Coverage expires", renews], ["Covered systems / equipment", coverage], ["Exclusions & maintenance requirements", exclusions], ["Price, deductible & service fee", terms]].filter(([, value]) => value?.trim()).map(([label, value]) => `${label}: ${value}`).join("\n") : providerMode ? [["Service", providerService], ["Contact", contact], ["Phone", phone], ["Email", email], ["Account / contract #", account], ["Starts", starts], ["Renews / expires", renews], ["Price & service schedule", terms]].filter(([, value]) => value?.trim()).map(([label, value]) => `${label}: ${value}`).join("\n") : "";
      const { data: entry, error } = await supabase.from("log_entries").insert({
        home_id: homeId, task_id: documentMode ? null : task?.id ?? null, title: documentMode ? `${DOCUMENT_PREFIX}${category}: ${title.trim()}` : service ? `Service — ${systemName}: ${title.trim()}` : taskRecordTitle(task?.title ?? title, mode), notes: documentMode ? [providerNotes, notes.trim(), files.length ? `Files: ${files.map((f) => f.name).join(", ")}` : ""].filter(Boolean).join("\n") : service ? [`System: ${systemName}`, `Status: ${status}`, invoice.trim() ? `Receipt/invoice: ${invoice.trim()}` : "", cost ? `Cost (USD): $${Number(cost).toFixed(2)}` : "", notes.trim()].filter(Boolean).join("\n") : notes || null, performed_by: by || null, performed_on: date, user_id: uid,
      }).select("id").single();
      if (error) throw error;
      if (!entry) throw new Error("Couldn't create the record.");
      for (const f of files) {
        const sha = await sha256File(f);
        const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
        const path = `${uid}/${entry.id}/${sha.slice(0, 16)}-${safe}`;
        const up = await supabase.storage.from("maintenance-media").upload(path, f, { contentType: f.type || "application/octet-stream" });
        if (up.error) throw up.error;
        const m = await supabase.from("log_media").insert({ entry_id: entry.id, path, mime: f.type || "application/octet-stream", size_bytes: f.size, sha256: sha, user_id: uid }).select("id").single();
        if (m.error) throw m.error;
        await chargeMediaStorage({ data: { mediaId: m.data.id } }).catch(() => { toast.warning("File saved, but its storage charge could not be recorded."); });
      }
      if (task && completing) {
        const { error: taskError } = await supabase.rpc("household_task_action", { _task: task.id, _entry: entry.id });
        if (taskError) throw new Error("Your record was saved, but the next due date couldn't be updated. Please refresh before retrying.");
      }
      toast.success("Logged — this record is now permanent.");
      qc.invalidateQueries(); onOpenChange(false);
      setTitle(""); setNotes(""); setBy(""); setFiles([]);
    } catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't save."); }
    finally { setBusy(false); }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{warrantyMode ? "Add warranty" : providerMode ? "Add contract or provider" : documentMode ? "File away documents" : service ? "Add service & receipts" : task ? `${actionName}: ${task.title}` : "Log maintenance"}</DialogTitle>
          <DialogDescription>{documentMode ? "Filed documents are permanent, stay out of warranty shares, and pass with the home if you transfer it. Existing file storage charges apply." : <>Saved records can't be edited or deleted, so warranty companies can trust them. {service ? "Service records don't automatically complete recurring maintenance tasks. File storage charges apply." : completing ? "Completing this task schedules it again at its recurring frequency." : mode === "skip" ? "Skipping records that the work wasn't done. Its due date stays unchanged; skipping doesn't satisfy warranty or lease obligations." : "Adding notes or media does not mark this task done or change its due date."}</>}</DialogDescription></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          {documentMode && !providerMode && !warrantyMode && <div><Label>Category</Label><Select value={category} onValueChange={setCategory}><SelectTrigger aria-label="Document category"><SelectValue /></SelectTrigger><SelectContent>{DOCUMENT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>}
          {providerMode && <><div><Label>Service type</Label><Select value={providerService} onValueChange={setProviderService}><SelectTrigger aria-label="Service type"><SelectValue /></SelectTrigger><SelectContent>{PROVIDER_SERVICES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>{[{ label: "Contact person", value: contact, set: setContact }, { label: "Phone", value: phone, set: setPhone }, { label: "Email", value: email, set: setEmail }, { label: "Account / contract number", value: account, set: setAccount }].map((field) => <div key={field.label}><Label>{field.label}</Label><Input aria-label={field.label} type={field.label === "Email" ? "email" : field.label === "Phone" ? "tel" : "text"} maxLength={200} value={field.value} onChange={(e) => field.set(e.target.value)} /></div>)}<div className="grid grid-cols-2 gap-3"><div><Label>Contract starts</Label><Input aria-label="Contract starts" type="date" value={starts} onChange={(e) => setStarts(e.target.value)} /></div><div><Label>Renews / expires</Label><Input aria-label="Renews / expires" type="date" value={renews} onChange={(e) => setRenews(e.target.value)} /></div></div><div><Label>Price & service schedule</Label><Input aria-label="Price & service schedule" maxLength={300} placeholder="Amount, billing frequency, visits and cancellation terms" value={terms} onChange={(e) => setTerms(e.target.value)} /></div></>}
          {warrantyMode && <>{[{ label: "Policy / contract number", value: account, set: setAccount }, { label: "Claims phone", value: phone, set: setPhone }, { label: "Claims email", value: email, set: setEmail }].map((field) => <div key={field.label}><Label>{field.label}</Label><Input aria-label={field.label} type={field.label === "Claims email" ? "email" : field.label === "Claims phone" ? "tel" : "text"} maxLength={200} value={field.value} onChange={(e) => field.set(e.target.value)} /></div>)}<div className="grid grid-cols-2 gap-3"><div><Label>Coverage starts</Label><Input aria-label="Coverage starts" type="date" value={starts} onChange={(e) => setStarts(e.target.value)} /></div><div><Label>Coverage expires</Label><Input aria-label="Coverage expires" type="date" value={renews} onChange={(e) => setRenews(e.target.value)} /></div></div><div><Label>Covered systems / equipment</Label><Textarea aria-label="Covered systems / equipment" value={coverage} onChange={(e) => setCoverage(e.target.value)} /></div><div><Label>Exclusions & maintenance requirements</Label><Textarea aria-label="Exclusions & maintenance requirements" value={exclusions} onChange={(e) => setExclusions(e.target.value)} /></div><div><Label>Price, deductible & service fee</Label><Input aria-label="Price, deductible & service fee" maxLength={300} value={terms} onChange={(e) => setTerms(e.target.value)} /></div></>}
          {service && <><div><Label>System or equipment</Label><Select value={system} onValueChange={setSystem}><SelectTrigger aria-label="System or equipment"><SelectValue placeholder="Choose what broke or was serviced" /></SelectTrigger><SelectContent>{serviceSystems.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}<SelectItem value="other">Other system or equipment</SelectItem></SelectContent></Select></div>{system === "other" && <Input aria-label="Other system name" required maxLength={120} placeholder="Name the system or equipment" value={otherSystem} onChange={(e) => setOtherSystem(e.target.value)} />}<div><Label>Service status</Label><Select value={status} onValueChange={setStatus}><SelectTrigger aria-label="Service status"><SelectValue /></SelectTrigger><SelectContent>{["Issue reported", "Awaiting repair", "Repaired", "Replaced", "Routine service"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div></>}
          {!task && <div><Label>{warrantyMode ? "Warranty company / title" : providerMode ? "Provider / company name" : documentMode ? "Document title" : service ? "Issue / service summary" : "What was done"}</Label><Input aria-label={warrantyMode ? "Warranty company / title" : providerMode ? "Provider / company name" : documentMode ? "Document title" : service ? "Issue / service summary" : "What was done"} required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></div>}
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{completing ? "Date done" : "Record date"}</Label><Input type="date" required max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div><Label>{service ? "Contractor / service provider" : completing ? "Done by" : "Recorded by"}</Label><Input aria-label={service ? "Contractor / service provider" : "Done by"} placeholder="Me / company name" value={by} onChange={(e) => setBy(e.target.value)} /></div>
          </div>
          {service && <div className="grid grid-cols-2 gap-3"><div><Label>Receipt / invoice number</Label><Input aria-label="Receipt / invoice number" value={invoice} onChange={(e) => setInvoice(e.target.value)} /></div><div><Label>Cost (USD, optional)</Label><Input aria-label="Cost in USD" type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} /></div></div>}
          <div><Label>{service ? "What broke, what was fixed, and follow-up details" : mode === "skip" ? "Why are you skipping?" : "Notes"}</Label><Textarea aria-label="Record details" required={service || mode === "skip" || mode === "note"} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={service ? "Symptoms, diagnosis, work carried out, parts replaced, warranty and any follow-up…" : mode === "skip" ? "Explain why the work wasn't done…" : "Filter size, readings, invoice #…"} /></div>
            <div><Label className="flex items-center gap-2"><Camera className="h-4 w-4" />{documentMode ? "Documents" : service ? "Receipts & proof files (PDF, photos or video)" : "Photos or video"}</Label>
            <Input aria-label={documentMode ? "Documents" : service ? "Receipts and proof files" : "Photos or video"} type="file" required={(documentMode && !providerMode && !warrantyMode) || mode === "media"} multiple accept={documentMode ? DOCUMENT_ACCEPT : service ? "image/*,video/*,application/pdf" : "image/*,video/*"} onChange={(e) => setFiles([...(e.target.files ?? [])])} />
            {files.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{files.length} file(s) — each gets a SHA-256 fingerprint</p>}</div>
          <Button className="w-full" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save permanent record"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
