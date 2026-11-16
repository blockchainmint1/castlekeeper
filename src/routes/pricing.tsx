import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/app/Brand";
import { Footer } from "@/components/app/Footer";
import { Button } from "@/components/ui/button";
import { PLANS, PAYG } from "@/lib/plans";

export const Route = createFileRoute("/pricing")({
  head: () => ({ meta: [
    { title: "Pricing & FAQ — Castle Keeper" },
    { name: "description", content: "Free, $9/month or $99/year. AI help and proof storage are pay-as-you-go — here's what things typically cost." },
    { property: "og:title", content: "Pricing & FAQ — Castle Keeper" },
    { property: "og:description", content: "Plans plus honest pay-as-you-go estimates for AI help and record storage." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Pricing,
});

const FAQ = [
  { q: "Why pay-as-you-go for the AI?", a: "Because some people ask the Keeper one question a year and others interrogate him nightly. You only pay for what you actually use, a few cents at a time, from your credits." },
  { q: "Why does storage cost anything?", a: "Your proof photos and videos are kept permanently and can't be deleted — that's what makes them trustworthy to a warranty company. You pay once when you upload, and that covers keeping it." },
  { q: "How do credits work?", a: "Top up with a card ($10, $25 or $50) or deposit TEXITcoin (TXC). Card top-ups are converted to TXC at the market price when you pay. Each use draws a little down, and every charge shows in your ledger." },
  { q: "What do I get with a membership?", a: "Access to Castle Keeper's member tools — more are on the way. Memberships don't include AI or storage; those stay pay-as-you-go so heavy users don't make everyone else pay more." },
  { q: "Can I cancel?", a: "Any time. You keep membership access until the end of the period you've paid for." },
  { q: "Are these prices exact?", a: "They're typical estimates. Actual charges depend on how long the question or file is, and on the TXC price at the time. Your ledger shows every exact charge." },
  { q: "Is sealing on the blockchain included?", a: "Sealing a record through File Fingerprint is paid separately with File Fingerprint fuel." },
];

function Pricing() {
  return (
    <div className="min-h-screen">
      <header className="bg-hero text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/"><Brand light /></Link>
          <Button asChild variant="heroOutline" size="sm"><Link to="/auth">Sign in</Link></Button>
        </div>
        <div className="mx-auto max-w-6xl px-6 pb-14 pt-6">
          <h1 className="text-5xl font-bold">Pricing</h1>
          <p className="mt-3 max-w-2xl text-lg opacity-85">Keeping a castle is expensive enough. Keeping track of it shouldn't be.</p>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-5 md:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.id} className="rounded-lg border bg-card p-6 shadow-card">
              <h2 className="font-semibold">{p.name}</h2>
              <div className="mt-2 text-4xl font-bold">{p.price}<span className="text-base font-normal text-muted-foreground">{p.per}</span></div>
              <p className="mt-3 text-sm text-muted-foreground">{p.blurb}</p>
            </div>
          ))}
        </div>
        <section className="mt-14">
          <h2 className="text-3xl font-bold">What things typically cost</h2>
          <p className="mt-2 text-muted-foreground">Pay-as-you-go, drawn from your credits. Estimates — your ledger shows the exact amount.</p>
          <table className="mt-5 w-full text-sm">
            <tbody>{PAYG.map((r) => <tr key={r.what} className="border-b"><td className="py-3 pr-4">{r.what}</td><td className="py-3 text-right font-medium">{r.cost}</td></tr>)}</tbody>
          </table>
          <p className="mt-3 text-sm text-muted-foreground">Logging maintenance and following your schedule is free. A typical homeowner — a few questions a month and a dozen photos — spends well under $2 a month.</p>
        </section>
        <section className="mt-14">
          <h2 className="text-3xl font-bold">Questions</h2>
          <dl className="mt-5 space-y-5">{FAQ.map((f) => <div key={f.q}><dt className="font-semibold">{f.q}</dt><dd className="mt-1 text-muted-foreground">{f.a}</dd></div>)}</dl>
        </section>
      </main>
      <Footer />
    </div>
  );
}
