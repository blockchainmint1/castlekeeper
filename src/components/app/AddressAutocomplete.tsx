import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { suggestAddresses } from "@/lib/places.functions";

export function AddressAutocomplete({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const suggest = useServerFn(suggestAddresses);
  const [items, setItems] = useState<{ id: string; text: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const token = useRef<string | null>(null);
  const seq = useRef(0);
  const picked = useRef(false);

  useEffect(() => {
    if (picked.current) { picked.current = false; return; }
    const q = value.trim();
    if (q.length < 3) { setItems([]); return; }
    const id = ++seq.current;
    const t = setTimeout(async () => {
      token.current ??= crypto.randomUUID();
      try { const r = await suggest({ data: { input: q, sessionToken: token.current } }); if (id === seq.current) { setItems(r); setOpen(true); setActive(-1); } }
      catch { if (id === seq.current) setItems([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [value, suggest]);

  function pick(text: string) { picked.current = true; token.current = null; onChange(text); setItems([]); setOpen(false); }

  return (
    <div className="relative flex-1">
      <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
      <Input className="h-11 pl-9" placeholder="123 Main Street, Anywhere USA" value={value} required autoComplete="off"
        role="combobox" aria-expanded={open && items.length > 0} aria-autocomplete="list"
        onChange={(e) => onChange(e.target.value)} onFocus={() => items.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!open || !items.length) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
          else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(items[active]!.text); }
          else if (e.key === "Escape") setOpen(false);
        }} />
      {open && items.length > 0 && (
        <ul role="listbox" className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-card">
          {items.map((s, i) => (
            <li key={s.id} role="option" aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(s.text); }}
              className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm ${i === active ? "bg-accent text-accent-foreground" : "hover:bg-muted"}`}>
              <MapPin className="h-3.5 w-3.5 shrink-0 opacity-60" />{s.text}</li>))}
          <li className="px-3 py-1 text-right text-[10px] text-muted-foreground">powered by Google</li>
        </ul>)}
    </div>
  );
}
