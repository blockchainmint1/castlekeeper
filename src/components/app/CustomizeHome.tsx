import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Loader2, Plus, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CUSTOM_CATEGORY, EXTRA_FEATURES, customNameAvailable, itemNameKey } from "@/lib/customize-items";

type Item = Database["public"]["Tables"]["home_items"]["Row"];
type Draft = { name: string; included: boolean; details: string };

export function CustomizeHome({ homeId, items, planning, onBuild }: { homeId: string; items: Item[]; planning: boolean; onBuild: () => Promise<void> }) {
  const qc = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [extraNames, setExtraNames] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const existing = (name: string) => items.find((i) => itemNameKey(i.name) === itemNameKey(name));
  const valueFor = (name: string): Draft => {
    const found = existing(name);
    return drafts[itemNameKey(name)] ?? { name, included: found?.included ?? false, details: found?.details ?? "" };
  };
  function patch(name: string, changes: Partial<Draft>) {
    setDrafts((old) => ({ ...old, [itemNameKey(name)]: { ...valueFor(name), ...changes } }));
  }
  function addOwn() {
    const clean = name.trim();
    if (!customNameAvailable(clean, [...items, ...extraNames.map((name) => ({ name }))])) { toast.error("That feature is already listed, or needs a name."); return; }
    setExtraNames((old) => [...old, clean]);
    patch(clean, { included: true });
    setOpen(clean);
    setName("");
  }
  async function save(rebuild: boolean) {
    setSaving(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in again to save your additions.");
      for (const draft of Object.values(drafts)) {
        const found = existing(draft.name);
        if (found) {
          const { error } = await supabase.from("home_items").update({ included: draft.included, details: draft.details.trim() || null }).eq("id", found.id).eq("home_id", homeId);
          if (error) throw error;
        } else if (draft.included) {
          const { error } = await supabase.from("home_items").insert({ home_id: homeId, user_id: user.id, category: CUSTOM_CATEGORY, name: draft.name, included: true, details: draft.details.trim() || null });
          if (error) throw error;
        }
      }
      await qc.invalidateQueries({ queryKey: ["items", homeId] });
      setDrafts({});
      toast.success("Your property features are saved.");
      if (rebuild) await onBuild();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save all changes. Please try again."); }
    finally { setSaving(false); }
  }
  const suggested = new Set(EXTRA_FEATURES.flatMap((g) => g.names).map(itemNameKey));
  const own = [...new Set([...items.filter((i) => i.category === CUSTOM_CATEGORY && !suggested.has(itemNameKey(i.name))).map((i) => i.name), ...extraNames])];
  function row(name: string) {
    const draft = valueFor(name);
    return <div key={name} className="border-b py-3">
      <div className="flex items-center gap-3">
        <Checkbox id={`feature-${itemNameKey(name)}`} checked={draft.included} disabled={saving || planning} onCheckedChange={(checked) => { patch(name, { included: checked === true }); if (checked) setOpen(name); }} />
        <label htmlFor={`feature-${itemNameKey(name)}`} className="min-w-0 flex-1 cursor-pointer text-sm font-medium">{name}</label>
        <Button variant="ghost" size="sm" disabled={!draft.included || saving || planning} aria-expanded={open === name} aria-label={`Details for ${name}`} onClick={() => setOpen(open === name ? null : name)}><span className="text-xs">Details</span><ChevronDown className="h-4 w-4" /></Button>
      </div>
      {open === name && draft.included && <div className="mt-3 pl-7"><label className="mb-1 block text-xs text-muted-foreground" htmlFor={`details-${itemNameKey(name)}`}>Location, type, model, age or anything the Keeper should know</label><Textarea id={`details-${itemNameKey(name)}`} aria-label={`Details about ${name}`} value={draft.details} maxLength={2000} disabled={saving || planning} placeholder="For example: behind the workshop, installed in 2022, last serviced in spring…" onChange={(e) => patch(name, { details: e.target.value })} /></div>}
    </div>;
  }
  return <div>
    <h2 className="text-2xl font-semibold">Part 3 · Customize</h2>
    <p className="mt-2 max-w-3xl text-muted-foreground">What did we miss? What else does your property have that needs to be monitored and maintained? A castle can have rather more than four walls and a temperamental boiler.</p>
    <div className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-3">
      {EXTRA_FEATURES.map((group) => <section key={group.category}><h3 className="border-b pb-2 text-lg font-semibold">{group.category}</h3>{group.names.map(row)}</section>)}
    </div>
    <section className="mt-8 border-t pt-6">
      <h3 className="text-lg font-semibold">Something else on the grounds?</h3>
      <div className="mt-3 flex max-w-xl flex-wrap gap-2"><Input className="min-w-0 flex-1" aria-label="Your own property feature" placeholder="Name a feature or piece of equipment" maxLength={120} disabled={saving || planning} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addOwn(); } }} /><Button variant="outline" disabled={!name.trim() || saving || planning} onClick={addOwn}><Plus className="h-4 w-4" />Add item</Button></div>
      <div className="mt-3 max-w-2xl">{own.map(row)}</div>
    </section>
    <div className="mt-6 border-t pt-5"><p className="mb-3 text-sm text-muted-foreground">Save your additions, then update the plan to include them. Rebuilding replaces the generated task list; your proof log and lease duties stay intact. Normal plan usage charges apply.</p><div className="flex flex-wrap gap-3"><Button variant="outline" disabled={saving || planning} onClick={() => save(false)}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save additions</Button><Button disabled={saving || planning} onClick={() => save(true)}>{saving || planning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}Save & update my plan</Button></div></div>
  </div>;
}