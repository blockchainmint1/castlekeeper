import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download, FileText, Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { signMedia } from "@/lib/share.functions";
import { DOCUMENT_PREFIX, DOCUMENT_CATEGORIES, isCabinetRecord, isProviderRecord, isWarrantyRecord } from "@/lib/document-records";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LogDialog } from "@/components/app/LogDialog";

type Entry = { id: string; title: string; notes: string | null; performed_on: string; log_media: { id: string; size_bytes: number }[] };
export function FileCabinet({ homeId, entries, providers = false, warranty = false }: { homeId: string; entries: Entry[]; providers?: boolean; warranty?: boolean }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [opening, setOpening] = useState<string | null>(null);
  const sign = useServerFn(signMedia);
  const documents = entries.filter((e) => warranty ? isWarrantyRecord(e.title) : providers ? isProviderRecord(e.title) : isCabinetRecord(e.title));
  const filtered = documents.filter((e) => (category === "all" || e.title.startsWith(`${DOCUMENT_PREFIX}${category}: `)) && `${e.title} ${e.notes ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  async function download(id: string) {
    const target = window.open("about:blank", "_blank");
    if (target) target.opener = null;
    setOpening(id);
    try {
      const { url } = await sign({ data: { mediaId: id } });
      if (!url) throw new Error("Couldn't open this file. Please try again.");
      if (target) target.location.href = url;
      else window.location.assign(url);
    } catch (e) { target?.close(); toast.error(e instanceof Error ? e.message : "Couldn't open this file."); }
    finally { setOpening(null); }
  }
  return <>
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-semibold">{warranty ? "Warranty" : providers ? "Contracts & service providers" : "The castle's file cabinet"}</h2><p className="mt-2 text-muted-foreground">{warranty ? "Your home and equipment warranties, coverage details and contracts." : providers ? "The people keeping your castle running: pest control, alarms, trades and regular services." : "Plans, receipts, warranties and the paperwork worth keeping."}</p><p className="mt-1 text-sm text-muted-foreground">Private to this home · not included in warranty shares · passes with the home on sale.</p>{(providers || warranty) && <p className="mt-1 text-sm text-muted-foreground">Renewal dates are recorded here; automatic renewal alerts are not enabled.</p>}</div><Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />{warranty ? "Add warranty" : providers ? "Add contract or provider" : "Add documents"}</Button></div>
    <div className="mb-5 flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search documents" className="pl-9" placeholder="Search documents…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>{!warranty && <Select value={category} onValueChange={setCategory}><SelectTrigger aria-label="Filter document category" className="w-full sm:w-52"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{DOCUMENT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>}</div>
    {!filtered.length && <p className="py-8 text-muted-foreground">{documents.length ? "No matching documents." : "Nothing filed away yet."}</p>}
    <div className="grid gap-3">{filtered.map((e) => <article key={e.id} className="rounded-lg border bg-card p-4"><div className="flex items-start justify-between gap-3"><h3 className="min-w-0 break-words font-semibold"><FileText className="mr-2 inline h-4 w-4 text-accent" />{e.title.slice(DOCUMENT_PREFIX.length)}</h3><span className="shrink-0 text-sm text-muted-foreground">{e.performed_on}</span></div><p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{e.notes}</p><div className="mt-3 flex flex-wrap gap-2">{e.log_media.map((m, i) => <Button key={m.id} variant="outline" size="sm" disabled={opening === m.id} onClick={() => download(m.id)}>{opening === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Open file {i + 1} · {(m.size_bytes / 1024).toFixed(0)} KB</Button>)}</div></article>)}</div>
    <LogDialog key={`document-${open}`} open={open} onOpenChange={setOpen} homeId={homeId} task={null} documentMode providerMode={providers} warrantyMode={warranty} />
  </>;
}