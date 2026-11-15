import { ShieldAlert } from "lucide-react";
import { DISCLAIMER } from "@/lib/home.functions";

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  if (compact) return <p className="text-xs text-muted-foreground">{DISCLAIMER}</p>;
  return (
    <div className="flex gap-3 rounded-lg border border-accent/40 bg-accent/10 p-4 text-sm">
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
      <div><strong>A word from the steward:</strong> {DISCLAIMER}</div>
    </div>
  );
}
