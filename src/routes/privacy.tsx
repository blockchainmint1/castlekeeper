import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/app/LegalPage";

export const Route = createFileRoute("/privacy")({ staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Privacy policy — Castle Keeper" },
      { name: "description", content: "What Castle Keeper collects, why, who sees it, and the choices you have — including what can never be un-published." },
      { property: "og:title", content: "Privacy policy — Castle Keeper" },
      { property: "og:description", content: "What Castle Keeper collects, why, who sees it, and the choices you have." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Privacy policy">
      <p className="text-xs text-muted-foreground">Last updated November 16, 2026 · The short version: we keep your castle's secrets. The chain keeps only what you tell it to.</p>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Account:</strong> your email address, and if you sign in with honest.money, your permanent honest.money member id.</li>
          <li><strong>Your home:</strong> the address you enter, facts from public listings (year built, size, features), and the systems you tell us about — including equipment label photos and the brand/model/serial details read from them.</li>
          <li><strong>Your records:</strong> maintenance log entries, the photos and videos you upload, and if you're renting, your lease.</li>
          <li><strong>Your conversations:</strong> your chat history with the Keeper — one saved conversation per home, clearable whenever you like.</li>
          <li><strong>Your treasury:</strong> your TXC deposit address, balance and credit ledger.</li>
        </ul>
      </section>

      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To build your upkeep plan, answer your questions, and keep your proof log.</li>
          <li>To charge credits for AI features and show your balance.</li>
          <li>To keep the service secure and the riff-raff out.</li>
        </ul>
        <p>We do not sell your personal information. We do not show advertising. Your home is your castle, not a billboard.</p>
      </section>

      <section>
        <h2>Who sees it</h2>
        <ul>
          <li><strong>You</strong> — your homes and records are private to your account.</li>
          <li><strong>Our hosting and database provider</strong> — stores everything under access controls.</li>
          <li><strong>AI providers</strong> — the text and photos you send the Keeper are processed by AI models to produce answers. Don't tell the Keeper anything you wouldn't want processed that way. He's discreet, but he does write letters home.</li>
          <li><strong>honest.money</strong> — if you sign in with honest.money, they vouch for you to us.</li>
          <li><strong>File Fingerprint / public infrastructure</strong> — only if you choose to seal a file. See below. Twice.</li>
        </ul>
      </section>

      <section>
        <h2>Help from the Honest Money Help Desk</h2>
        <p>The Get help button connects to <a href="https://help.honest.money">help.honest.money</a>. Its help panel loads in the background when a page opens, so that service receives ordinary connection information such as your IP address and browser details even before you open the panel. Messages and contact details you choose to enter are processed by the help desk to answer your questions and handle support tickets. We do not automatically send your private home records or wallet credentials to it. The help desk is not a way to sign in, approve wallet activity or authorize account changes.</p>
      </section>

      <section>
        <h2>The permanent parts — read this twice</h2>
        <p>
          Maintenance log entries and their media are <strong>append-only</strong>: once saved, they cannot be edited or
          deleted. That is deliberate — it's what makes the record trustworthy to warranty companies, and it applies to
          everyone equally, including us.
        </p>
        <p>
          When you seal a file through File Fingerprint, its fingerprint, title and date are published to public, permanent
          infrastructure (IPFS and blockchain). <strong>That publication can never be undone or deleted, by anyone, ever.</strong>
          Record books are named without your street address, but even so: only seal what you'd be comfortable reading aloud
          in public in fifty years.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <ul>
          <li>Clear the Keeper's memory of a home at any time from the Ask the Keeper tab. He'll pretend it never happened, because it didn't.</li>
          <li>Correct equipment details read from labels before saving them.</li>
          <li>Never seal a file at all — sealing is always your explicit act, never automatic.</li>
          <li>Request account deletion by contacting us. Note: append-only log records and anything already sealed to public infrastructure cannot be removed. We warned you in the section above, in bold.</li>
        </ul>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          Photos, videos and leases live in private storage readable only by your account. Wallet keys are derived server-side
          from a protected seed; your deposit address can only receive funds, never send them. No system is perfectly secure,
          but we build for the worst day, not the best one.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>If we change this policy we'll update the date above. Keep using the service and you've accepted the new policy. The steward will note it in the ledger.</p>
      </section>
    </LegalPage>
  );
}
