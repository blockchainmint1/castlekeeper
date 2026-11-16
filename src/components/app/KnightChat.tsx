import { useEffect, useRef, useState } from "react";
import { Send, Loader2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { askDemoKnight } from "@/lib/demo-knight.functions";
import knight from "@/assets/knight-keeper.jpg";

const FREE = 10;
const OPENERS = [
  "Tell me, you haven't changed the furnace filter in a year, have you... Go on. I can smell the dust from here.",
  "Ah, a visitor. Let me guess — the gutters are currently a thriving woodland ecosystem?",
  "Welcome, sire. When did you last flush the water heater? \"Never\" is an answer, just a tragic one.",
  "Hm. You have the look of someone whose dryer vent is 40% lint and 60% fire hazard. Prove me wrong.",
];

type Turn = { role: "user" | "assistant"; text: string };

export function KnightChat() {
  const [turns, setTurns] = useState<Turn[]>([{ role: "assistant", text: OPENERS[0]! }]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(0);
  const [signedIn, setSignedIn] = useState(false);
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    const n = Number(localStorage.getItem("grimsby_chats") ?? 0) || 0;
    setUsed(n);
    void supabase.auth.getSession().then(({ data }) => { setSignedIn(!!data.session); if (!data.session && n >= FREE) setLocked(true); });
  }, []);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { setTurns([{ role: "assistant", text: OPENERS[Math.floor(Math.random() * OPENERS.length)]! }]); }, []);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }, [turns, busy]);

  async function send() {
    const text = draft.trim().slice(0, 600);
    if (!text || busy || locked) return;
    const next = [...turns, { role: "user" as const, text }];
    setTurns(next); setDraft(""); setBusy(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const r = await askDemoKnight({ data: { turns: next.slice(-13), accessToken: sess.session?.access_token, usedBefore: used } });
      setTurns((t) => [...t, { role: "assistant", text: r.text }]);
      if (!sess.session) {
        const n = used + 1; setUsed(n); localStorage.setItem("grimsby_chats", String(n));
        if (r.needLogin || n >= FREE) setLocked(true);
      }
    } catch {
      setTurns((t) => [...t, { role: "assistant", text: "My quill has snapped. Do try again in a moment." }]);
    } finally { setBusy(false); input.current?.focus(); }
  }

  return (
    <section className="mt-20 grid overflow-hidden rounded-lg border bg-card shadow-card md:grid-cols-[2fr_3fr]">
      <img src={knight} alt="Sir Grimsby, a smug knight holding a filthy air filter" width={896} height={1024} loading="lazy" className="h-full max-h-[520px] w-full object-cover" />
      <div className="flex flex-col p-6">
        <h2 className="text-3xl font-bold">Ask Sir Grimsby</h2>
        <p className="mt-1 text-sm text-muted-foreground">Our knight judges your castle so the warranty company doesn't have to. Ask him anything about your home.</p>
        <div ref={box} className="mt-4 h-72 space-y-3 overflow-y-auto rounded-md border bg-secondary/40 p-4">
          {turns.map((t, i) => t.role === "assistant"
            ? <p key={i} className="max-w-[90%] text-sm leading-relaxed">{t.text}</p>
            : <p key={i} className="ml-auto w-fit max-w-[85%] rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">{t.text}</p>)}
          {busy && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Sir Grimsby sighs and adjusts his visor…</p>}
        </div>
        {locked ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-md border bg-secondary p-3 text-sm">
            <span>You've used your {FREE} free chats with Sir Grimsby. Sign in to keep going.</span>
            <Button asChild size="sm"><Link to="/auth">Sign in</Link></Button>
          </div>
        ) : (<>
        {!signedIn && <p className="mt-2 text-xs text-muted-foreground">{Math.max(0, FREE - used)} of {FREE} free chats left</p>}
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <Textarea ref={input} value={draft} maxLength={600} rows={2} placeholder="Confess your maintenance sins…" className="resize-none"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
          <Button type="submit" size="icon" className="h-auto w-12 shrink-0" disabled={busy || !draft.trim()} aria-label="Send"><Send className="h-4 w-4" /></Button>
        </form>
        </>)}
        <p className="mt-2 text-xs text-muted-foreground">Comedy and general tips only — a tracking app, not a contractor. Check local codes and consult a licensed pro. <Link to="/homes" className="underline">Claim your castle</Link> for a real plan.</p>
      </div>
    </section>
  );
}
