import { DISCLAIMER } from "@/lib/home.functions";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera, CalendarCheck, Fingerprint, MapPin, ScrollText, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/app/Brand";
import { Footer } from "@/components/app/Footer";
import { KnightChat } from "@/components/app/KnightChat";
import { PricingCards } from "@/components/app/PricingCards";
import hero from "@/assets/castle-hero.jpg";

export const Route = createFileRoute("/")({ staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Castle Keeper — Proof your home was cared for" },
      { name: "description", content: "Enter an address, get an AI upkeep plan, and log photo and video proof that home warranty companies can trust." },
      { property: "og:title", content: "Castle Keeper — Proof your home was cared for" },
      { property: "og:description", content: "AI home maintenance plans with tamper-evident proof of upkeep for home warranties." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const steps = [
  { icon: MapPin, title: "Name your castle", body: "We look up the real listing — year built, size, pool, outbuildings — plus local climate and soil." },
  { icon: Sparkles, title: "Survey the realm", body: "Castle Keeper lists the systems your home likely has. Keep or remove each one." },
  { icon: CalendarCheck, title: "Receive your royal plan", body: "A tailored upkeep schedule, with warranty-critical jobs flagged." },
  { icon: Camera, title: "Keep the royal record", body: "Snap photos or video when you do the work. Each file gets a digital fingerprint." },
];

function Landing() {
  return (
    <div className="min-h-screen">
      <header className="bg-hero text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Brand light />
          <Button asChild variant="heroOutline" size="sm"><Link to="/auth">Sign in</Link></Button>
        </div>
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-20 pt-10 md:grid-cols-2"><div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1 text-sm"><ShieldCheck className="h-4 w-4" /> Every castle needs a keeper</p>
          <h1 className="max-w-3xl text-5xl font-bold leading-[1.05] md:text-6xl">Long live your castle.</h1>
          <p className="mt-6 max-w-xl text-lg opacity-85">Castles don't crumble overnight — they crumble from the filter nobody changed. Get a royal upkeep plan built from your actual address, and keep permanent proof of every job.</p>
          <div className="mt-8 flex gap-3">
            <Button asChild variant="hero" size="lg"><Link to="/homes">Claim your castle</Link></Button>
          </div>
        </div>
        <img src={hero} alt="A homeowner wearing a crown changes the air filter at the door of their castle-like home" width={1280} height={960} className="rounded-lg shadow-card" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-6 md:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-lg border bg-card p-6 shadow-card">
              <div className="mb-4 flex items-center justify-between"><s.icon className="h-6 w-6 text-accent" /><span className="font-display text-3xl text-muted-foreground/50">0{i + 1}</span></div>
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
        <KnightChat />
        <section className="mt-20" aria-labelledby="pricing-h">
          <h2 id="pricing-h" className="text-3xl font-bold">Choose your keep</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">Start free. Upgrade when the castle starts talking back.</p>
          <div className="mt-6"><PricingCards /></div>
          <p className="mt-4 text-sm"><Link to="/pricing" className="text-primary underline">See what things cost and the FAQ</Link></p>
        </section>
        <section className="mt-20 grid items-center gap-10 rounded-lg border bg-secondary p-10 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">A record fit for the crown — and the warranty company</h2>
            <p className="mt-4 text-muted-foreground">Log entries can't be edited or deleted after they're saved, and every photo and video carries a SHA-256 fingerprint — ready to anchor to IPFS and blockchain through File Fingerprint.</p>
            <p className="mt-4 text-sm"><Link to="/guides/home-warranty-claim-denied-lack-of-maintenance" className="text-primary underline">Guide: home warranty claim denied for lack of maintenance (free log template)</Link></p>
          </div>
          <div className="flex items-center gap-4 rounded-lg bg-card p-6 shadow-card">
            <Fingerprint className="h-12 w-12 shrink-0 text-primary" />
            <div className="text-sm"><div className="font-semibold">HVAC spring service — 3 photos</div><div className="mt-1 break-all font-mono text-xs text-muted-foreground">sha256 9f2c…a41e · logged Apr 12 · permanent</div></div>
          </div>
        </section>
        <section className="mt-20 grid items-center gap-10 rounded-lg border bg-secondary p-10 md:grid-cols-2">
          <div className="flex items-center gap-4 rounded-lg bg-card p-6 shadow-card">
            <ScrollText className="h-12 w-12 shrink-0 text-primary" />
            <div className="text-sm"><div className="font-semibold">Lease uploaded — 6 tenant duties found</div><div className="mt-1 text-xs text-muted-foreground">"Tenant shall replace HVAC filters monthly" — §7.2 · reminder set</div></div>
          </div>
          <div>
            <h2 className="text-3xl font-bold">Renting? The castle still needs a keeper.</h2>
            <p className="mt-4 text-muted-foreground">Just because you don't hold the deed doesn't mean you're not responsible to maintain the castle — check your lease! Upload it and Castle Keeper reads the fine print, pulls out every upkeep duty you're on the hook for, and turns them into reminders — so a missed filter never becomes a costly repair bill or a fight over your deposit.</p>
            <div className="mt-6"><Button asChild variant="hero" size="lg"><Link to="/auth">Check your lease</Link></Button></div>
          </div>
        </section>
      </main>
      <div className="border-t py-6 text-center text-xs text-muted-foreground"><p className="mx-auto max-w-2xl px-6">{DISCLAIMER}</p></div>
      <Footer />
    </div>
  );
}
