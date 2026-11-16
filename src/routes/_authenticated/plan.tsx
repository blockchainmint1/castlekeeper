import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getBusinessPlan } from "@/lib/business-plan.functions";

export const Route = createFileRoute("/_authenticated/plan")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Private business plan — Castle Keeper" },
    { name: "description", content: "Restricted Castle Keeper planning document." },
    { property: "og:title", content: "Private business plan — Castle Keeper" },
    { property: "og:description", content: "Restricted Castle Keeper planning document." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow, noarchive" },
  ] }),
  component: PlanPage,
});

function PlanPage() {
  const getPlan = useServerFn(getBusinessPlan);
  const { data, error } = useQuery({ queryKey: ["private-business-plan"], queryFn: () => getPlan(), retry: false, gcTime: 0 });
  if (error) return <main className="mx-auto max-w-4xl px-6 py-16"><h1 className="text-3xl">Private business plan</h1><p className="mt-4 text-muted-foreground">{error.message}</p></main>;
  if (!data) return <main className="flex items-center justify-center gap-3 py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading the plan…</main>;
  function download() {
    if (!data) return;
    const url = URL.createObjectURL(new Blob([data.markdown], { type: "text/markdown" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "castle-keeper-million-user-business-plan.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <main className="mx-auto max-w-4xl px-6 py-12">
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-6"><span className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">The royal strategy · Confidential</span><Button variant="outline" onClick={download}><Download className="h-4 w-4" />Download plan</Button></div>
    <article className="space-y-5 text-base leading-relaxed [&_h1]:mb-6 [&_h1]:text-4xl [&_h1]:font-bold [&_h2]:border-t [&_h2]:pt-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:pt-4 [&_h3]:text-xl [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:space-y-3 [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:space-y-3 [&_ol]:pl-6 [&_a]:break-words [&_a]:text-primary [&_a]:underline [&_p]:break-words">
      <ReactMarkdown>{data.markdown}</ReactMarkdown>
    </article>
  </main>;
}