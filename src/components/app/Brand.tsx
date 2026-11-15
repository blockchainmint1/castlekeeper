import { Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className={`flex items-center gap-2 font-display text-xl font-bold ${light ? "text-primary-foreground" : "text-primary"}`}>
      <Crown className="h-6 w-6" aria-hidden /> Castle Keeper
    </Link>
  );
}
