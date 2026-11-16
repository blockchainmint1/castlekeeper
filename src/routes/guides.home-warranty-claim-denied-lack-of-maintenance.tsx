import { createFileRoute, Link } from "@tanstack/react-router";
import { Brand } from "@/components/app/Brand";
import { Footer } from "@/components/app/Footer";
import { Button } from "@/components/ui/button";

const URL = "https://castlekeeper.ai/guides/home-warranty-claim-denied-lack-of-maintenance";
const TITLE = "Home Warranty Claim Denied for Lack of Maintenance? What to Do — Castle Keeper";
const DESC = "Why home warranty companies deny claims for lack of maintenance, real cases from the news, what the big providers' contracts say, and a free maintenance-log template.";

export const Route = createFileRoute("/guides/home-warranty-claim-denied-lack-of-maintenance")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE }, { name: "description", content: DESC },
      { property: "og:title", content: TITLE }, { property: "og:description", content: DESC },
      { property: "og:type", content: "article" }, { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@type": "Article", headline: "Home warranty claim denied for lack of maintenance: what it means and how to prevent it",
      description: DESC, url: URL, publisher: { "@type": "Organization", name: "Castle Keeper", url: "https://castlekeeper.ai" },
    }) }],
  }),
  component: Guide,
});

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="text-primary underline">{children}</a>
);

const LOG_ROWS = [
  ["Date", "The day the work was done"],
  ["System or appliance", "e.g. HVAC, water heater, dishwasher"],
  ["Brand / model / serial", "From the label — proves which unit you serviced"],
  ["What was done", "Filter changed, coils cleaned, tank flushed"],
  ["Done by", "You, or the company name and license number"],
  ["Cost and receipt #", "Keep the invoice; it's your strongest evidence"],
  ["Photos (before / after)", "Dated photos showing the unit and the work"],
  ["Next due", "So the next one doesn't slip"],
];

function Guide() {
  return (
    <div className="min-h-screen">
      <header className="bg-hero text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/"><Brand light /></Link>
          <Button asChild variant="heroOutline" size="sm"><Link to="/auth">Sign in</Link></Button>
        </div>
        <div className="mx-auto max-w-3xl px-6 pb-14 pt-6">
          <p className="text-sm uppercase tracking-wider opacity-75">Guide</p>
          <h1 className="mt-2 text-4xl font-bold md:text-5xl">Home warranty claim denied for lack of maintenance</h1>
          <p className="mt-4 text-lg opacity-85">What it means, real cases from the news, what the big companies' contracts say — and a free log so it never happens to your castle.</p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-12 px-6 py-14 leading-relaxed">
        <section className="rounded-lg border bg-secondary p-6">
          <h2 className="text-xl font-bold">The short answer</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>Most home warranties pay for breakdowns from normal wear and tear, and many exclude failures blamed on neglect or missing upkeep.</li>
            <li>The technician the warranty company sends usually writes the report that decides the claim. Your dated records are what argue back.</li>
            <li>Keep a log: date, what was done, who did it, receipts and photos. <a href="#template" className="text-primary underline">Get the free template below.</a></li>
          </ul>
        </section>

        <section>
          <h2 className="text-3xl font-bold">Why warranty companies deny claims for lack of maintenance</h2>
          <p className="mt-4">A home warranty is a service contract, not insurance. Consumer Reports found that claims may be denied because of poor maintenance, improper installation or pre-existing problems (<A href="https://www.wkyc.com/article/money/consumer/home-warranty-warning-consumer-reports-exclusions-denials-poor-maintenance-improper-installation-preexisting-problems/507-c8a4d35b-5bbf-402e-8a1e-ee7141dae01f">Consumer Reports via WKYC, July 2026</A>). Back in 2014, it noted that claims get denied "because the consumer can't prove that a broken item was properly maintained" (<A href="https://www.consumerreports.org/cro/news/2014/09/why-you-should-avoid-home-warranties/index.htm">Consumer Reports, 2014</A>).</p>
          <p className="mt-4">The usual suspects: an air conditioner that ran on a clogged filter, a water heater never flushed, a fridge with dusty coils, a clogged dishwasher filter. If the technician writes "failure consistent with lack of maintenance," the burden shifts to you.</p>
        </section>

        <section>
          <h2 className="text-3xl font-bold">Real cases from the news</h2>
          <div className="mt-6 space-y-6">
            <article className="rounded-lg border bg-card p-6 shadow-card">
              <h3 className="text-lg font-semibold">Felice Weiner, Arizona — asked for three years of AC records</h3>
              <p className="mt-2">With temperatures over 100 degrees, her house wouldn't cool. She says her warranty company, Sensible Home Warranty, told her to get a new compressor and asked her to prove maintenance on the AC for the last three years. She did, and the claim was still denied. The company later appeared to go out of business, and Arizona issued a cease-and-desist order. Source: <A href="https://www.abc15.com/news/let-joe-know/one-key-thing-to-do-before-hiring-business">ABC15 Arizona, June 2014</A>.</p>
            </article>
            <article className="rounded-lg border bg-card p-6 shadow-card">
              <h3 className="text-lg font-semibold">Michelle Bogan, Louisiana — "they needed maintenance records"</h3>
              <p className="mt-2">First-time buyers whose AC failed in December. She says the same company went back and forth for months saying they needed maintenance records or they wouldn't fix it. The contract said a home inspection could stand in for records on a newly bought home. She sent the inspection report and some of the previous owner's records, and still got no repair. Source: <A href="https://www.ktbs.com/news/ark-la-tex-resident-scammed-by-home-warranty-company/article_40e47562-aaff-56a9-8f07-19ffe6d7206e.html">KTBS, February 2014</A>.</p>
            </article>
            <article className="rounded-lg border bg-card p-6 shadow-card">
              <h3 className="text-lg font-semibold">New Jersey v. Choice Home Warranty — years of records demanded</h3>
              <p className="mt-2">New Jersey's Division of Consumer Affairs sued Choice Home Warranty, alleging it denied claims using deceptive tactics (<A href="https://www.njconsumeraffairs.gov/News/Pages/07282014.aspx">NJ Consumer Affairs, July 2014</A>). The state alleged claims were denied because customers couldn't submit multiple years of maintenance records. The company agreed to pay $779,913.93 and revise its practices, according to the <A href="https://www.app.com/story/money/business/2015/06/15/choice-home-warranty/71248424/">Asbury Park Press, June 2015</A>. These were allegations settled out of court.</p>
            </article>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">The lesson in each case is the same: the homeowner was asked for proof, sometimes years of it, after the breakdown.</p>
        </section>

        <section className="rounded-lg border-2 border-dashed p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Example — hypothetical, not a real person</p>
          <h2 className="mt-2 text-2xl font-bold">Two neighbors, one heat wave</h2>
          <p className="mt-3">Imagine two neighbors in North Texas whose 9-year-old AC compressors fail in the same August week. Both have the same warranty. The technician notes a heavily clogged filter at both houses.</p>
          <p className="mt-3"><b>Neighbor A</b> has nothing written down. They're sure they changed the filter "a few months ago." The claim is denied, and the replacement bill lands on them.</p>
          <p className="mt-3"><b>Neighbor B</b> has a log: filters changed every 60–90 days with dated photos, a spring tune-up invoice from a licensed company, and the unit's model and serial number on file. They send it with an appeal and have something concrete to argue with.</p>
          <p className="mt-3 text-sm text-muted-foreground">This is an illustration. Records don't guarantee a claim is paid. That depends on your contract and the company.</p>
        </section>

        <section>
          <h2 className="text-3xl font-bold">What the big warranty companies' contracts say</h2>
          <p className="mt-4">Contracts differ, and so do versions of the same company's contract by state and year. An independent review of published contracts by <A href="https://warranta.co/coverage/lack-of-maintenance-denials/">Warranta (August 2026)</A> found:</p>
          <ul className="mt-4 list-disc space-y-3 pl-5">
            <li><b>Choice Home Warranty:</b> its user agreement "only covers failures due to normal wear and tear" and "does not cover routine maintenance or malfunction due to misuse, abuse, neglect, or physical damage."</li>
            <li><b>American Home Shield:</b> its current specimen contract lists insufficient maintenance as a covered cause, a friendlier position.</li>
            <li><b>First American:</b> its 2016 Southern Arizona real-estate plans cover unknown failures tied to lack of maintenance.</li>
            <li><b>Select Home Warranty, 2-10 Home Buyers Warranty and others:</b> read the "Exclusions" or "Limitations" section of your own contract. Look for the words maintenance, neglect, wear and tear, and pre-existing.</li>
          </ul>
          <p className="mt-4">Even when a contract is generous on maintenance, records still help with the other common denial reasons: pre-existing problems and improper installation.</p>
        </section>

        <section>
          <h2 className="text-3xl font-bold">If your claim was already denied</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5">
            <li>Ask for the denial in writing, with the exact contract clause and the technician's report.</li>
            <li>Gather everything dated: invoices, receipts, photos, your home inspection report, the unit's age from its label.</li>
            <li>Appeal in writing through the company's claims process, and attach your evidence.</li>
            <li>Ask whether a second technician's opinion is allowed.</li>
            <li>If that fails, file a complaint with your state's regulator for home warranties (in many states the Department of Insurance) and the Better Business Bureau.</li>
          </ol>
          <p className="mt-3 text-sm text-muted-foreground">This isn't legal advice. Check your contract and your state's rules, and consult a professional for big decisions.</p>
        </section>

        <section id="template" className="rounded-lg border bg-secondary p-6">
          <h2 className="text-3xl font-bold">Free home maintenance log template</h2>
          <p className="mt-3">Print it, or open it in Excel or Google Sheets. Fill in one row every time you do upkeep.</p>
          <table className="mt-5 w-full text-sm">
            <thead><tr className="border-b text-left"><th className="py-2 pr-4">Column</th><th className="py-2">What to write</th></tr></thead>
            <tbody>{LOG_ROWS.map(([c, w]) => <tr key={c} className="border-b"><td className="py-2 pr-4 font-medium">{c}</td><td className="py-2 text-muted-foreground">{w}</td></tr>)}</tbody>
          </table>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="hero"><a href="/templates/home-maintenance-log-template.csv" download>Download the template (spreadsheet)</a></Button>
            <Button asChild variant="outline"><Link to="/homes">Or let Castle Keeper keep it for you</Link></Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Castle Keeper does this automatically: it builds your upkeep schedule from your address, reminds you, and saves each job with photos that can't be edited or deleted later, each with a digital fingerprint that proves it hasn't been changed. Then you can share a view-only record with your warranty company.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
