import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/app/LegalPage";
import { Disclaimer } from "@/components/app/Disclaimer";

export const Route = createFileRoute("/terms")({ staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Terms of service — Castle Keeper" },
      { name: "description", content: "The rules of the realm: what Castle Keeper provides, what it doesn't, and how accounts, records and TXC credits work." },
      { property: "og:title", content: "Terms of service — Castle Keeper" },
      { property: "og:description", content: "The rules of the realm for Castle Keeper accounts, maintenance records and TXC credits." },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <LegalPage title="Terms of service">
      <p className="text-xs text-muted-foreground">Last updated November 15, 2026 · Read by the steward so you don't have to. (You should still read it.)</p>

      <section>
        <h2>1. What Castle Keeper is</h2>
        <p>
          Castle Keeper is a home maintenance tracking service. It surveys your castle, draws up an upkeep plan, reminds you
          what is due, and keeps a permanent record of the work you log — photos, videos and all. It is part of the honest.money
          ecosystem, and it takes the "keeper" part seriously.
        </p>
      </section>

      <section>
        <h2>2. What Castle Keeper is not</h2>
        <Disclaimer />
        <p>
          The plans, chat answers and label readings come from AI, which — like a confident uncle at a barbecue — can be
          persuasive and wrong at the same time. You are responsible for your own home. If a job involves gas, electricity,
          structure, roofing or water, put the phone down and call a licensed professional. The steward insists.
        </p>
      </section>

      <section>
        <h2>3. Your account</h2>
        <ul>
          <li>Sign in with your honest.money account, or with email and a password. Either way, one crown per head.</li>
          <li>You must be an adult, and the details you give us about yourself and your home must be true.</li>
          <li>Everything that happens under your account is your responsibility — guard your keys as you would the castle gate.</li>
        </ul>
      </section>

      <section>
        <h2>4. Permanent records — the whole point</h2>
        <p>
          Log entries, photos and videos are <strong>append-only</strong>: once saved, they cannot be edited or deleted —
          not by you, not by us, not by anyone. That isn't a limitation; it's the product. A record that can be quietly
          "tidied up" the night before a warranty claim is worth precisely nothing.
        </p>
        <p>
          If you choose to seal a file through File Fingerprint, its fingerprint and timestamp are published to public,
          permanent infrastructure (IPFS and blockchain). Sealed records can <em>never</em> be removed. So: seal the furnace
          service, not the family argument in the background of the video.
        </p>
      </section>

      <section>
        <h2>5. TXC credits and billing</h2>
        <ul>
          <li>AI features (plans, answers, photo analysis) and monthly home plans are paid in credits held in TEXITcoin (TXC).</li>
          <li>Top up by sending TXC to your personal deposit address; it's credited once the network confirms it.</li>
          <li>AI features cost the provider's price times our published markup, converted to TXC at the market rate at that moment.</li>
          <li>TXC's price moves. Your balance's dollar value will wander. Spent credits are spent — no refunds.</li>
          <li>Castle Keeper is not a bank, an exchange, or an investment scheme. Credits buy upkeep, not riches.</li>
        </ul>
      </section>

      <section>
        <h2>6. Acceptable use</h2>
        <ul>
          <li>Only record homes you own, rent, or are authorized to manage. Keeping a log of your neighbour's castle is creepy.</li>
          <li>Don't upload anything illegal, anyone else's private documents, or content you have no right to share.</li>
          <li>Don't probe, break or overload the service, and don't forge maintenance records. Forged proof is the one crime this castle was built to prevent.</li>
        </ul>
      </section>

      <section>
        <h2>7. Renters</h2>
        <p>
          Upload your lease and Castle Keeper will pick out the duties it appears to place on you, so you don't end up in
          default over a filter. This is a reading aid, not legal advice. Your signed lease is the only version that counts —
          when in doubt, read the thing, or ask someone with a law degree and a billing rate.
        </p>
      </section>

      <section>
        <h2>8. Liability</h2>
        <p>
          The service is provided "as is." To the maximum extent the law allows, Castle Keeper and the honest.money ecosystem
          are not liable for missed maintenance, denied warranty claims, property damage, AI suggestions gone sideways,
          TXC price movements, or service interruptions. Our total liability is limited to what you paid us in the previous
          12 months. We wish every document were this honest about this bit.
        </p>
      </section>

      <section>
        <h2>9. Changes and termination</h2>
        <p>
          We may update these terms; keep using the service and you've accepted the new ones. You may leave whenever you like —
          the drawbridge is never locked from the inside. We may suspend accounts that break these rules. Permanent records
          and sealed fingerprints remain exactly as described above, forever, which is rather longer than either of us.
        </p>
      </section>

      <section>
        <h2>10. Governing law</h2>
        <p>These terms are governed by the laws of the State of Texas, USA. Everything is bigger there, including the courts' patience.</p>
      </section>
    </LegalPage>
  );
}
