import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Camera, Crown, Loader2, Send, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { askHelper } from "@/lib/home.functions";
import { uploadHelperPhoto } from "./upload";
import { Disclaimer } from "./Disclaimer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p)}</>;
}

function SignedImg({ path }: { path: string }) {
  const url = useQuery({ queryKey: ["signed", path], staleTime: 50 * 60_000, queryFn: async () => (await supabase.storage.from("maintenance-media").createSignedUrl(path, 3600)).data?.signedUrl });
  return url.data ? <img src={url.data} alt="Your photo" className="mb-2 max-h-56 rounded" /> : null;
}

export function HelperChat({ homeId }: { homeId: string }) {
  const qc = useQueryClient();
  const ask = useServerFn(askHelper);
  const key = ["helper", homeId];
  const msgs = useQuery({ queryKey: key, queryFn: async () => (await supabase.from("helper_messages").select("*").eq("home_id", homeId).order("created_at")).data ?? [] });
  const [q, setQ] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs.data?.length, busy]);
  useEffect(() => { if (!file) { setPreview(null); return; } const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); }, [file]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy || (!q.trim() && !file)) return;
    setBusy(true); setPending(q.trim() || "What do you make of this?");
    try {
      const imagePath = file ? await uploadHelperPhoto(file, "helper") : undefined;
      await ask({ data: { homeId, question: q, imagePath } });
      setQ(""); setFile(null);
      await qc.invalidateQueries({ queryKey: key });
    } catch (err) { toast.error(err instanceof Error ? err.message : "The steward is indisposed. Try again."); }
    finally { setBusy(false); setPending(null); taRef.current?.focus(); }
  }
  async function clear() {
    if (!confirm("Clear the steward's memory of this conversation? Your maintenance records are not affected.")) return;
    await supabase.from("helper_messages").delete().eq("home_id", homeId);
    qc.invalidateQueries({ queryKey: key });
  }

  const list = msgs.data ?? [];
  return (
    <div className="space-y-4">
      <Disclaimer />
      <div className="rounded-lg border bg-card shadow-card">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div className="flex items-center gap-2 font-semibold"><Crown className="h-4 w-4 text-accent" /> The Castle Keeper</div>
          {list.length > 0 && <Button variant="ghost" size="sm" onClick={clear}><Trash2 className="h-4 w-4" /> Clear memory</Button>}
        </div>
        <div className="max-h-[60vh] space-y-4 overflow-y-auto p-5">
          {list.length === 0 && !pending && (
            <p className="text-sm italic text-muted-foreground">"Ah. You've inherited the place, then. My condolences — and congratulations. Tell me what's creaking, leaking or smoking, or show me a photo, and we'll see what can be salvaged."</p>
          )}
          {list.map((m) => m.role === "user" ? (
            <div key={m.id} className="ml-auto max-w-[85%] rounded-lg bg-primary px-4 py-3 text-sm text-primary-foreground">
              {m.image_path && <SignedImg path={m.image_path} />}{m.content}
            </div>
          ) : (
            <div key={m.id} className="max-w-[90%] whitespace-pre-wrap text-sm leading-relaxed"><Rich text={m.content} /></div>
          ))}
          {pending && <>
            <div className="ml-auto max-w-[85%] rounded-lg bg-primary px-4 py-3 text-sm text-primary-foreground">{preview && <img src={preview} alt="" className="mb-2 max-h-56 rounded" />}{pending}</div>
            <div className="flex items-center gap-2 text-sm italic text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> The steward is squinting at it…</div>
          </>}
          <div ref={endRef} />
        </div>
        <form onSubmit={send} className="space-y-2 border-t p-4">
          {preview && !busy && <div className="relative inline-block"><img src={preview} alt="Selected" className="h-20 rounded" /><button type="button" aria-label="Remove photo" onClick={() => setFile(null)} className="absolute -right-2 -top-2 rounded-full bg-background p-0.5 shadow"><X className="h-3 w-3" /></button></div>}
          <Textarea ref={taRef} autoFocus rows={2} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="e.g. There's a puddle under the water heater. Should I be worried?" />
          <div className="flex items-center justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-primary">
              <Camera className="h-4 w-4" /> Snap or add a photo
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
            <Button type="submit" disabled={busy || (!q.trim() && !file)}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Ask</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
