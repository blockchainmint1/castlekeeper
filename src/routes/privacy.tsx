import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/app/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy — Castle Keeper" },
      { name: "description", content: "What Castle Keeper collects, why, who sees it, and the choices you have — including what can never be un-published." },
      { property: "og:title", content: "Privacy policy — Castle Keeper" },
      { property: "og:description", content: "What Castle Keeper collects, why, who sees it, and the choices you have." },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Privacy policy">
      <p className="text-xs text-muted-foreground">Last updated November 15, 2026</p>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Account:</strong> your email address, and if you sign in with honest.money, your permanent honest.money member id.</li>
          <li><strong>Your home:</strong> the address you enter, facts gathered from public listings (year built, size, features), and the systems you tell us about — including equipment label photos and the brand/model/serial details read from them.</li>
          <li><strong>Your records:</strong> maintenance log entries, photos and videos you upload, and if you're renting, your lease document.</li>
          <li><strong>Your conversations:</strong> your chat history with the Keeper (one saved conversation per home, which you can clear at any time).</li>
          <li><strong>Your treasury:</strong> your TXC deposit address, balance and credit ledger.</li>
        </ul>
      </section>

      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To build your upkeep plan, answer your questions, and keep your proof log.</li>
          <li>To charge credits for AI features and show your balance.</li>
          <li>To keep the service secure and prevent abuse.</li>
        </ul>
        <p>We do not sell your personal information. We do not show advertising.</p>
      </section>

      <section>
        <h2>Who sees it</h2>
        <ul>
          <li><strong>You</strong> — your homes and records are private to your account.</li>
          <li><strong>Our hosting and database provider</strong> — stores the data under access controls.</li>
          <li><strong>AI providers</strong> — the text and photos you send to the Keeper are processed by AI models to produce answers. Don't share secrets with the Keeper you wouldn't want processed this way.</li>
          <li><strong>honest.money</strong> — if you sign in with honest.money, they confirm your identity to us.</li>
          <li><strong>File Fingerprint / public infrastructure</strong> — only if you choose to seal a file. See the warning below.</li>
        </ul>
      </section>

      <section>
        <h2>The permanent parts — read this twice</h2>
        <p>
          Maintenance log entries and their media are <strong>append-only</strong>: they cannot be edited or deleted once saved.
          This is deliberate, so the record stays trustworthy for warranty companies.
        </p>
        <p>
          When you seal a file through File Fingerprint, its fingerprint, title and date are published to public, permanent
          infrastructure (IPFS and blockchain). <strong>That publication can never be undone or deleted, by anyone.</strong>
          Record books are named without your street address, but only seal things you are comfortable being public forever.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <ul>
          <li>Clear the Keeper's memory of a home at any time from the Ask the Keeper tab.</li>
          <li>Correct equipment details read from labels before saving them.</li>
          <li>Choose never to seal a file — sealing is always your explicit action.</li>
          <li>Request account deletion by contacting us. Note: append-only log records and anything already sealed to public infrastructure cannot be removed.</li>
        </ul>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          Photos, videos and leases are stored in private storage readable only by your account. Wallet keys are derived
          server-side from a protected seed; your deposit address can only receive funds. No system is perfectly secure,
          but we design for the worst day, not the best one.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>If we change this policy we'll update the date above. Continued use means you accept the new policy.</p>
      </section>
    </LegalPage>
  );
}
