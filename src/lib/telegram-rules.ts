export const DISCLAIMER_SHORT = "Castle Keeper is a tracking app, not a repair manual — check local codes and call a licensed pro for gas, electrical, roofing or structural work.";

/** "/log@bot Changed filter" → { name: "log", arg: "Changed filter" }. Plain text → name "". */
export function parseCommand(text: string): { name: string; arg: string } {
  const m = /^\/([a-z]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i.exec(text.trim());
  if (!m) return { name: "", arg: text.trim() };
  return { name: m[1]!.toLowerCase(), arg: (m[2] ?? "").trim() };
}
