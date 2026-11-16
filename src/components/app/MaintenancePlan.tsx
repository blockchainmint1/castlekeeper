import { CalendarDays, Camera, CheckCircle2, NotebookPen, ShieldCheck, SkipForward } from "lucide-react";
import type { TaskRecordMode } from "@/lib/task-records";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { dueStatus, frequencyLabel } from "@/lib/schedule";
import { PLAN_SECTIONS, planSectionFor } from "@/lib/plan-sections";
import type { Database } from "@/integrations/supabase/types";

import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type Task = Database["public"]["Tables"]["tasks"]["Row"];

export function MaintenancePlan({ tasks, today, onDone, onRecord, people = [], userId }: { people?: { user_id: string; label: string }[] | undefined; userId?: string | undefined; tasks: Task[]; today: string; onDone: (task: Task) => void; onRecord: (task: Task, mode: TaskRecordMode) => void }) {
  const [mine, setMine] = useState(false);
  const qc = useQueryClient();
  async function assign(taskId: string, value: string) {
    const { error } = await supabase.rpc("household_task_action", { _task: taskId, ...(value === "unassigned" ? {} : { _assignee: value }) });
    if (error) { toast.error(error.message); return; }
    await qc.invalidateQueries({ queryKey: ["tasks"] });
  }
  if (!tasks.length) return <p className="text-muted-foreground">No plan yet — build one from the Parts tab.</p>;
  const sorted = tasks.filter((t) => !mine || t.assigned_to === userId).sort((a, b) => a.next_due.localeCompare(b.next_due));
  const overdue = tasks.filter((t) => dueStatus(t.next_due, today) === "overdue").length;
  const soon = tasks.filter((t) => dueStatus(t.next_due, today) === "due-soon").length;
  const next = sorted[0];

  return <div>
    <div className="mb-4 flex gap-2"><Button size="sm" variant={mine ? "outline" : "default"} onClick={() => setMine(false)}>All tasks</Button><Button size="sm" variant={mine ? "default" : "outline"} onClick={() => setMine(true)}>Assigned to me</Button></div>
    <div className="mb-6 max-w-3xl">
      <h2 className="text-2xl font-semibold">Your recurring tasks</h2>
      <p className="mt-2 text-muted-foreground">{tasks.length} recurring tasks across your home's upkeep calendar — not {tasks.length} jobs to tackle in one sitting. They're grouped by how often they repeat, not by when they're next due.</p>
      <p className="mt-2 text-sm text-muted-foreground">Each completed task comes round again at its set frequency. Notes, photos and skipped-work records stay in your proof log without counting as completed maintenance.</p>
      <p className="mt-3 text-sm font-medium">{overdue > 0 ? `${overdue} overdue · ` : ""}{soon} due today or in the next 14 days · {tasks.length - overdue - soon} scheduled for later</p>
      {next && <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0" /><span>Earliest due: <span className="font-medium text-foreground">{next.title}</span> · {next.next_due}</span></p>}
      <p className="mt-2 text-sm text-muted-foreground">A new plan's dates are starting points, not proof that anything is broken. Keep any safety warnings and lease or warranty requirements in mind.</p>
    </div>
    <Accordion type="multiple" className="border-t">
      {PLAN_SECTIONS.map((section) => {
        const list = sorted.filter((t) => planSectionFor(t) === section.id);
        if (!list.length && section.id !== "daily" && section.id !== "weekly") return null;
        if (!list.length) return <div key={section.id} className="border-b py-4"><h3 className="flex items-center gap-2 text-lg font-semibold">{section.title}<Badge variant="secondary">0 tasks</Badge></h3><p className="mt-1 text-sm text-muted-foreground">{section.description}</p></div>;
        const late = list.filter((t) => dueStatus(t.next_due, today) === "overdue").length;
        const near = list.filter((t) => dueStatus(t.next_due, today) === "due-soon").length;
        return <AccordionItem key={section.id} value={section.id}>
          <AccordionTrigger className="gap-4 py-5 hover:no-underline">
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2"><span className="text-lg font-semibold">{section.title}</span><Badge variant="secondary">{list.length} {list.length === 1 ? "task" : "tasks"}</Badge></span>
              <span className="mt-1 block max-w-3xl text-sm font-normal text-muted-foreground">{section.description}</span>
              <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {late > 0 && <span className="text-destructive">{late} overdue</span>}
                {near > 0 && <span className="text-accent">{near} due within 14 days</span>}
                {late === 0 && near === 0 && <span className="text-muted-foreground">Scheduled for later</span>}
                <span className="text-muted-foreground">Earliest due {list[0]?.next_due}</span>
              </span>
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <div className="grid gap-3">
              {list.map((t) => { const status = dueStatus(t.next_due, today); return <div key={t.id} className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{t.title}</h3>
                    <Badge variant="secondary"><CalendarDays className="mr-1 h-3 w-3" />{t.frequency_months === 12 ? "Annually" : frequencyLabel(t.frequency_months)}</Badge>
                    {t.warranty_critical && <Badge className="bg-accent text-accent-foreground"><ShieldCheck className="mr-1 h-3 w-3" />Warranty proof</Badge>}
                    {t.lease_required && <Badge variant="secondary" title={t.lease_clause ?? ""}>Required by lease</Badge>}
                    {!t.diy && <Badge variant="outline">Pro recommended</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>
                  {people.length > 0 && <div className="mt-3 max-w-56"><Select value={t.assigned_to ?? "unassigned"} onValueChange={(v) => void assign(t.id, v)}><SelectTrigger aria-label={`Assign ${t.title}`}><SelectValue placeholder="Unassigned" /></SelectTrigger><SelectContent><SelectItem value="unassigned">Unassigned</SelectItem>{people.map((p) => <SelectItem key={p.user_id} value={p.user_id}>{p.label}{p.user_id === userId ? " (you)" : ""}</SelectItem>)}</SelectContent></Select></div>}
                  <p className="mt-1 text-xs text-muted-foreground">{t.item_name}{t.season && t.season !== "Any" ? ` · ${t.season}` : ""}{t.est_minutes ? ` · ~${t.est_minutes} min` : ""}{t.last_done ? ` · last done ${t.last_done}` : ""}</p>
                  {t.lease_clause && <p className="mt-1 text-xs italic text-muted-foreground">Lease: {t.lease_clause}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:max-w-56">
                  <span className={`text-sm font-medium ${status === "overdue" ? "text-destructive" : status === "due-soon" ? "text-accent" : "text-muted-foreground"}`}>{status === "overdue" ? "Overdue " : "Due "}{t.next_due}</span>
                  <Button size="sm" onClick={() => onDone(t)}><CheckCircle2 className="h-4 w-4" />Done</Button>
                  <Button size="sm" variant="outline" onClick={() => onRecord(t, "skip")}><SkipForward className="h-4 w-4" />Skip</Button>
                  <Button size="sm" variant="outline" onClick={() => onRecord(t, "note")}><NotebookPen className="h-4 w-4" />Add note</Button>
                  <Button size="sm" variant="outline" onClick={() => onRecord(t, "media")}><Camera className="h-4 w-4" />Photos/video</Button>
                </div>
              </div>; })}
            </div>
          </AccordionContent>
        </AccordionItem>;
      })}
    </Accordion>
  </div>;
}