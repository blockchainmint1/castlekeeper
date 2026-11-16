import { Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";

export function Footer() {
  return (
    <footer className="no-print border-t py-8 text-center text-sm text-muted-foreground">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex items-center justify-center gap-2 font-display text-base font-bold text-primary">
          <Crown className="h-4 w-4" aria-hidden /> Castle Keeper
        </div>
        <p className="mt-2">
          Part of the{" "}
          <a href="https://honest.money" target="_blank" rel="noreferrer" className="text-primary underline-offset-2 hover:underline">
            honest.money ecosystem
          </a>
        </p>
        <nav className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2" aria-label="Legal">
          <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
          <Link to="/terms" className="hover:text-foreground">Terms</Link>
          <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link to="/manifesto" className="hover:text-foreground">Manifesto</Link>
        </nav>
      </div>
    </footer>
  );
}
