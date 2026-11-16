import { createFileRoute } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { businessPlan } from "@/lib/business-plan";

export const Route = createFileRoute("/plan")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Business plan — Castle Keeper" },
    { name: "description", content: "Castle Keeper’s partnership-led strategy to reach one million users." },
    { property: "og:title", content: "Business plan — Castle Keeper" },
    { property: "og:description", content: "Castle Keeper’s partnership-led strategy to reach one million users." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow, noarchive" },
  ] }),
  component: PlanPage,
});

function PlanPage() {
  function download() {
    const url = URL.createObjectURL(new Blob([businessPlan], { type: "text/markdown" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "castle-keeper-million-user-business-plan.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <main className="mx-auto max-w-4xl px-6 py-12">
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-6"><span className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">The royal strategy</span><Button variant="outline" onClick={download}><Download className="h-4 w-4" />Download plan</Button></div>
    <article className="space-y-5 text-base leading-relaxed [&_h1]:mb-6 [&_h1]:text-4xl [&_h1]:font-bold [&_h2]:border-t [&_h2]:pt-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:pt-4 [&_h3]:text-xl [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:space-y-3 [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:space-y-3 [&_ol]:pl-6 [&_a]:break-words [&_a]:text-primary [&_a]:underline [&_p]:break-words">
      <ReactMarkdown>{businessPlan}</ReactMarkdown>
    </article>
  </main>;
}