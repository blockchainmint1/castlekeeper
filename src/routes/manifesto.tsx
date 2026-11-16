import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/app/LegalPage";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/manifesto")({ staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "The Castle Keeper manifesto" },
      { name: "description", content: "Every castle needs a keeper. Why we believe honest records of honest work are worth more than promises." },
      { property: "og:title", content: "The Castle Keeper manifesto" },
      { property: "og:description", content: "Every castle needs a keeper. Honest records of honest work, kept forever." },
    ],
  }),
  component: Manifesto,
});

function Manifesto() {
  return (
    <LegalPage title="The Castle Keeper manifesto">
      <section>
        <h2>Every castle needs a keeper.</h2>
        <p>
          A castle doesn't fall in a day. It falls in a thousand skipped afternoons — the filter nobody changed, the gutter
          nobody cleared, the slow drip under the sink that everybody meant to get to. By the time the wall cracks, the bill
          has a lot of zeroes and the warranty company has a lot of questions.
        </p>
      </section>

      <section>
        <h2>Neglect is expensive. Proof is cheap.</h2>
        <p>
          Most homeowners do the work. Few can prove it. When a claim comes due, "I changed that filter every spring"
          is worth exactly nothing against "show me." We think that's backwards. Honest work deserves an honest record —
          one that can't be edited after the fact, backdated, or lost in a drawer.
        </p>
      </section>

      <section>
        <h2>So we keep the record the way a steward would.</h2>
        <ul>
          <li>A plan built from your actual home — its age, its systems, its soil and weather — not a generic checklist.</li>
          <li>A log that can't be rewritten. Once it's written, it's written. That's what makes it worth trusting.</li>
          <li>Fingerprints for every photo and video, ready to be sealed to public, permanent infrastructure.</li>
          <li>A keeper who answers your questions plainly, tells you when a job is beyond you, and never pretends a tracking app is a tradesman.</li>
        </ul>
      </section>

      <section>
        <h2>Honest money for honest work.</h2>
        <p>
          Castle Keeper is part of the honest.money ecosystem. The credits that power it are held in TEXITcoin — mined in
          Texas, by individuals, on a network anyone can audit. We think the money should be as honest as the records.
        </p>
      </section>

      <section>
        <h2>The covenant.</h2>
        <p>
          Keep your castle, and we'll keep your record. Long live your castle.
        </p>
        <div className="pt-2">
          <Button asChild variant="hero"><Link to="/homes">Claim your castle</Link></Button>
        </div>
      </section>
    </LegalPage>
  );
}
