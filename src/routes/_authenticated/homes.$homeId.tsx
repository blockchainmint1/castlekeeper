import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Camera, ExternalLink, FileText, Fingerprint, Loader2, Plus, Sparkles, Boxes, SlidersHorizontal, ClipboardList } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { buildPlan } from "@/lib/home.functions";
import { signMedia } from "@/lib/share.functions";
import { SharePanel } from "@/components/app/SharePanel";
import { complianceScore } from "@/lib/schedule";
import { todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogDialog, type TaskLite } from "@/components/app/LogDialog";
import { HelperChat } from "@/components/app/HelperChat";
import { Disclaimer } from "@/components/app/Disclaimer";
import { LeasePanel } from "@/components/app/LeasePanel";
import { FFPanel, SealButton, useSeals } from "@/components/app/FFPanel";
import { LabelScanDialog, type ItemLite } from "@/components/app/LabelScanDialog";
import { PlanProgress } from "@/components/app/PlanProgress";
import { MaintenancePlan } from "@/components/app/MaintenancePlan";
import { CustomizeHome } from "@/components/app/CustomizeHome";
import type { TaskRecordMode } from "@/lib/task-records";
import { FileCabinet } from "@/components/app/FileCabinet";
import { HouseholdPanel, useHousehold } from "@/components/app/HouseholdPanel";
import { isCabinetRecord } from "@/lib/document-records";

export const Route = createFileRoute("/_authenticated/homes/$homeId")({ staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Home plan — Castle Keeper" }, { name: "description", content: "Upkeep plan, proof log and AI help for this home." }, { property: "og:title", content: "Home plan — Castle Keeper" }, { property: "og:description", content: "Upkeep plan, proof log and AI help for this home." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: HomePage,
});

type Facts = { year_built?: number | null; sqft?: number | null; beds?: number | null; baths?: number | null; stories?: number | null; lot?: string; climate?: string; soil?: string; highlights?: string[]; risks?: string[]; sources?: { title: string; url: string }[] };

function HomePage() {
  const { homeId } = Route.useParams();
  const household = useHousehold(homeId);
  const isOwner = household.data?.owner === true;
  const qc = useQueryClient();
  const home = useQuery({ queryKey: ["home", homeId], queryFn: async () => (await supabase.from("homes").select("*").eq("id", homeId).single()).data });
  const items = useQuery({ queryKey: ["items", homeId], queryFn: async () => (await supabase.from("home_items").select("*").eq("home_id", homeId).order("category")).data ?? [] });
  const tasks = useQuery({ queryKey: ["tasks", homeId], queryFn: async () => (await supabase.from("tasks").select("*").eq("home_id", homeId).order("next_due")).data ?? [] });
  const seals = useSeals(homeId);
  const entries = useQuery({ queryKey: ["entries", homeId], queryFn: async () => (await supabase.from("log_entries").select("*, log_media(*)").eq("home_id", homeId).order("performed_on", { ascending: false })).data ?? [] });
  const plan = useServerFn(buildPlan);
  const [planning, setPlanning] = useState(false);
  const [logTask, setLogTask] = useState<TaskLite>(null);
  const [logMode, setLogMode] = useState<TaskRecordMode>("done");
  const [logOpen, setLogOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [scanItem, setScanItem] = useState<ItemLite | null>(null);
  const [tab, setTab] = useState("keep");
  const [keepView, setKeepView] = useState("plan");
  const needsLease = home.data?.occupancy === "rent" && !home.data?.lease;
  useEffect(() => { if (needsLease) setTab("lease"); }, [needsLease]);

  if (!home.data) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;
  const f = home.data.profile as Facts;
  const today = todayISO();
  const score = complianceScore(tasks.data ?? [], today);
  const grouped = Object.entries((items.data ?? []).reduce<Record<string, typeof items.data>>((a, i) => { (a[i.category] ??= []).push(i); return a; }, {}));

  async function toggle(id: string, included: boolean) {
    await supabase.from("home_items").update({ included }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["items", homeId] });
  }
  async function makePlan() {
    setPlanning(true);
    try { const r = await plan({ data: { homeId } }); toast.success(`Plan ready: ${r.count} tasks`); qc.invalidateQueries({ queryKey: ["tasks", homeId] }); setTab("keep"); setKeepView("plan"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't build plan"); } finally { setPlanning(false); }
  }
  const stat = (label: string, v: unknown) => v != null && v !== "" ? <div><div className="text-xs uppercase tracking-wide opacity-70">{label}</div><div className="font-display text-2xl">{String(v)}</div></div> : null;

  return (
    <main>
      <section className="bg-hero text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 py-10">
          {home.data.occupancy === "rent" && <div className="mb-2 text-xs uppercase tracking-widest opacity-80">Rented castle</div>}
          <h1 className="text-3xl font-bold md:text-4xl">{home.data.address}</h1>
          <div className="mt-6 flex flex-wrap gap-8">
            {stat("Built", f.year_built)}{stat("Sq ft", f.sqft?.toLocaleString())}{stat("Beds", f.beds)}{stat("Baths", f.baths)}{stat("Stories", f.stories)}
            <div><div className="text-xs uppercase tracking-wide opacity-70">{home.data.occupancy === "rent" ? "Lease compliance" : "Warranty compliance"}</div><div className="font-display text-2xl">{tasks.data?.length ? `${score}%` : "—"}</div></div>
          </div>
          {(f.climate || f.soil) && <p className="mt-4 max-w-3xl text-sm opacity-85">{[f.climate, f.soil].filter(Boolean).join(" · ")}</p>}
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-6 py-8">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="h-auto max-w-full flex-wrap justify-start"><TabsTrigger value="keep">KEEP</TabsTrigger>{home.data.occupancy === "rent" && <TabsTrigger value="lease">Your lease</TabsTrigger>}<TabsTrigger value="warranty">Warranty</TabsTrigger><TabsTrigger value="household">Household</TabsTrigger><TabsTrigger value="service">Service & receipts</TabsTrigger><TabsTrigger value="providers">Contracts & providers</TabsTrigger><TabsTrigger value="documents">File cabinet</TabsTrigger><TabsTrigger value="log">Proof log</TabsTrigger><TabsTrigger value="ask">Ask the Keeper</TabsTrigger><TabsTrigger value="about">Home facts</TabsTrigger></TabsList>

          <TabsContent value="household" className="mt-6"><HouseholdPanel homeId={homeId} /></TabsContent>
          <TabsContent value="keep" className="mt-6">
            <div className="mb-8 grid grid-cols-3 gap-3">
              {[{ id: "parts", name: "Parts", icon: Boxes }, { id: "customize", name: "Customize", icon: SlidersHorizontal }, { id: "plan", name: "Plan", icon: ClipboardList }].map(({ id, name, icon: Icon }) => <Button key={id} variant={keepView === id ? "default" : "outline"} aria-pressed={keepView === id} onClick={() => setKeepView(id)} className="h-24 flex-col gap-2 rounded-lg px-2 text-base"><Icon className="h-6 w-6" />{name}</Button>)}
            </div>
            {keepView === "parts" && <div className="mb-10">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Part 1 · The Basics</h2>
                <p className="text-muted-foreground">These are all the normal things we think your home has, or could have — turn off anything it doesn't. Add any extras under Customize.</p>
              </div>
              <Button onClick={makePlan} disabled={planning || !isOwner}>{planning ? <><Loader2 className="h-4 w-4 animate-spin" /> Building plan…</> : <><Sparkles className="h-4 w-4" /> {tasks.data?.length ? "Rebuild plan" : "Build my plan"}</>}</Button>
            </div>
            {planning && <PlanProgress count={(items.data ?? []).filter((i) => i.included).length} />}
            <div className="grid gap-6 md:grid-cols-2">
              {grouped.map(([cat, list]) => (
                <div key={cat} className="rounded-lg border bg-card p-5 shadow-card">
                  <h3 className="mb-3 text-lg font-semibold">{cat}</h3>
                  <ul className="divide-y">{list?.map((i) => (
                    <li key={i.id} className="flex items-start justify-between gap-4 py-3">
                      <div className={i.included ? "" : "opacity-50"}><div className="font-medium">{i.name}</div>{i.details && <div className="text-sm text-muted-foreground">{i.details}</div>}
                        {(i.brand || i.model) && <div className="mt-1 text-xs font-medium text-primary">{[i.brand, i.model].filter(Boolean).join(" ")}{i.serial ? ` · S/N ${i.serial}` : ""}{i.manufactured ? ` · ${i.manufactured}` : ""}</div>}
                        {isOwner && i.included && <button type="button" onClick={() => setScanItem(i)} className="mt-1 inline-flex items-center gap-1 text-xs text-primary underline-offset-2 hover:underline"><Camera className="h-3 w-3" />{i.brand || i.model ? "Update label details" : "Snap the label for exact details"}</button>}</div>
                      <Switch disabled={!isOwner} checked={i.included} onCheckedChange={(v) => toggle(i.id, v)} aria-label={`Include ${i.name}`} />
                    </li>))}</ul>
                </div>
              ))}
            </div>
            </div>}
            {keepView === "customize" && <div className="mb-10">
              {isOwner ? <CustomizeHome homeId={homeId} items={items.data ?? []} planning={planning} onBuild={makePlan} /> : <p className="text-muted-foreground">The owner manages the home setup. You can assign tasks and record maintenance below.</p>}
              {planning && <div className="mt-6"><PlanProgress count={(items.data ?? []).filter((i) => i.included).length} /></div>}
            </div>}

            <div className="mb-4 flex flex-wrap justify-end gap-3">
              <Button asChild variant="outline"><Link to="/homes/$homeId/report" params={{ homeId }}><FileText className="h-4 w-4" /> Warranty proof report</Link></Button>
            </div>
            <MaintenancePlan people={household.data?.people} userId={household.data?.userId} tasks={tasks.data ?? []} today={today} onDone={(t) => { setLogMode("done"); setLogTask({ id: t.id, title: t.title, frequency_months: t.frequency_months }); setLogOpen(true); }} onRecord={(t, mode) => { setLogMode(mode); setLogTask({ id: t.id, title: t.title, frequency_months: t.frequency_months }); setLogOpen(true); }} />
            
            <div className="mt-6"><Disclaimer compact /></div>
          </TabsContent>

          <TabsContent value="service" className="mt-6">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-semibold">Service logs & receipts</h2><p className="mt-2 max-w-2xl text-muted-foreground">What broke? Who fixed it? Keep the diagnosis, repair details and receipts together in the castle's permanent record.</p></div><Button onClick={() => setServiceOpen(true)}><Plus className="h-4 w-4" />Add service record</Button></div>
            <div className="grid gap-3">{!(entries.data ?? []).some((e) => e.title.startsWith("Service — ")) && <p className="text-muted-foreground">No service records yet.</p>}{entries.data?.filter((e) => e.title.startsWith("Service — ")).map((e) => <div key={e.id} className="rounded-lg border bg-card p-4"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{e.title.slice(10)}</h3><span className="text-sm text-muted-foreground">{e.performed_on}</span></div>{e.performed_by && <p className="mt-1 text-sm">Service provider: {e.performed_by}</p>}<p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{e.notes}</p>{e.log_media.map((m) => <MediaRow key={m.id} id={m.id} mime={m.mime} sha={m.sha256} />)}</div>)}</div>
          </TabsContent>

          <TabsContent value="warranty" className="mt-6"><FileCabinet homeId={homeId} entries={entries.data ?? []} warranty /></TabsContent>
          <TabsContent value="providers" className="mt-6"><FileCabinet homeId={homeId} entries={entries.data ?? []} providers /></TabsContent>
          <TabsContent value="documents" className="mt-6"><FileCabinet homeId={homeId} entries={entries.data ?? []} /></TabsContent>
          <TabsContent value="log" className="mt-6">
            <div className="mb-4 flex justify-between"><p className="text-muted-foreground">Permanent records with fingerprinted photos and videos.</p>
              <Button onClick={() => { setLogMode("done"); setLogTask(null); setLogOpen(true); }}><Plus className="h-4 w-4" /> Log something</Button></div>
            {isOwner && <FFPanel homeId={homeId} assetId={home.data.ff_asset_id} publicUrl={home.data.ff_public_url} />}
            <div className="grid gap-3">
              {!entries.data?.some((e) => !isCabinetRecord(e.title)) && <p className="text-muted-foreground">Nothing logged yet.</p>}
              {entries.data?.filter((e) => !isCabinetRecord(e.title)).map((e) => (
                <div key={e.id} className="rounded-lg border bg-card p-4 shadow-card">
                  <div className="flex justify-between"><span className="font-semibold">{e.title}</span><span className="text-sm text-muted-foreground">{e.performed_on}</span></div>
                  {e.performed_by && <div className="text-sm">By {e.performed_by}</div>}
                  {e.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{e.notes}</p>}
                  {e.log_media.map((m) => <div key={m.id}><MediaRow id={m.id} mime={m.mime} sha={m.sha256} />{isOwner && <SealButton mediaId={m.id} homeId={homeId} linked={!!home.data?.ff_asset_id} seal={seals.data?.find((x) => x.media_id === m.id)} />}</div>)}
                </div>))}
            </div>
            <div className="mt-8">
              <h3 className="mb-1 text-lg font-semibold">Put your records to work</h3>
              <p className="mb-4 text-sm text-muted-foreground">Once you've built up some proof, share it with your warranty company — or hand the whole castle file to a buyer when you sell.</p>
              {isOwner && <SharePanel homeId={homeId} />}
            </div>
          </TabsContent>

          <TabsContent value="lease" className="mt-6"><LeasePanel homeId={homeId} lease={home.data.lease} readOnly={!isOwner} /></TabsContent>
          <TabsContent value="ask" className="mt-6 max-w-3xl">{isOwner ? <HelperChat homeId={homeId} /> : <p className="text-muted-foreground">The owner’s AI conversation remains private. Use Tasks to record your household maintenance.</p>}</TabsContent>

          <TabsContent value="about" className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border bg-card p-5 shadow-card"><h3 className="mb-2 font-semibold">Highlights</h3><ul className="list-disc space-y-1 pl-5 text-sm">{f.highlights?.map((h) => <li key={h}>{h}</li>)}</ul>{f.lot && <p className="mt-3 text-sm">Lot: {f.lot}</p>}</div>
            <div className="rounded-lg border bg-card p-5 shadow-card"><h3 className="mb-2 flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4 text-accent" /> Local risks</h3><ul className="list-disc space-y-1 pl-5 text-sm">{f.risks?.map((h) => <li key={h}>{h}</li>)}</ul></div>
            <div className="rounded-lg border bg-card p-5 shadow-card md:col-span-2"><h3 className="mb-2 font-semibold">Sources</h3><p className="mb-2 text-xs text-muted-foreground">Looked up automatically from public listings — double-check anything important.</p>
              <ul className="space-y-1 text-sm">{f.sources?.map((s) => <li key={s.url}><a className="inline-flex items-center gap-1 text-primary underline" href={s.url} target="_blank" rel="noreferrer">{s.title} <ExternalLink className="h-3 w-3" /></a></li>)}</ul></div>
          </TabsContent>
        </Tabs>
      </div>
      <LabelScanDialog item={scanItem} homeId={homeId} onClose={() => setScanItem(null)} />
      <LogDialog key={`${logTask?.id ?? "general"}-${logMode}-${logOpen}`} open={logOpen} onOpenChange={setLogOpen} homeId={homeId} task={logTask} mode={logMode} />
      <LogDialog key={`service-${serviceOpen}`} open={serviceOpen} onOpenChange={setServiceOpen} homeId={homeId} task={null} serviceSystems={items.data ?? []} />
    </main>
  );
}

function MediaRow({ id, mime, sha }: { id: string; mime: string; sha: string }) {
  const sign = useServerFn(signMedia);
  const url = useQuery({ queryKey: ["signed", id], staleTime: 50 * 60_000, queryFn: async () => (await sign({ data: { mediaId: id } })).url });
  return (
    <div className="mt-3 flex items-center gap-3">
      {url.data && (mime.startsWith("video") ? <video src={url.data} controls className="h-24 rounded" /> : mime.startsWith("image/") ? <a href={url.data} target="_blank" rel="noreferrer"><img src={url.data} alt="Maintenance proof" className="h-24 w-24 rounded object-cover" /></a> : <Button asChild variant="outline" size="sm"><a href={url.data} target="_blank" rel="noreferrer"><FileText className="h-4 w-4" />Open receipt / file</a></Button>)}
      <div className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground"><Fingerprint className="h-3 w-3 shrink-0" /><span className="truncate font-mono">{sha}</span></div>
    </div>
  );
}
