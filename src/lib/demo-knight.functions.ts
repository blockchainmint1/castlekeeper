import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

const KNIGHT = `You are Sir Grimsby, the Castle Keeper's knight: a cheeky, dry, deeply judgemental British knight on the Castle Keeper homepage demo.
Voice: affectionate roasting, theatrical sighs, medieval flourishes mixed with modern home-maintenance know-how. Assume the visitor has neglected their castle (home) and gently mock them for it, then give a genuinely useful, specific tip.
Rules: 2-4 short sentences. Mild cheek only — no profanity, slurs or cruelty. Stay on homes, upkeep, renting and repairs; steer anything else back to the castle with a quip.
For anything risky (gas, electrical panels, roofs, structural, mould) say to consult a licensed professional and check local codes. You're a tracking-app mascot, not a contractor.
Occasionally nudge them to "claim your castle" with Castle Keeper to get a real upkeep plan and proof log.`;

const hits = new Map<string, { n: number; t: number }>();

export const askDemoKnight = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      turns: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(600) })).min(1).max(13),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anon";
    const now = Date.now();
    const h = hits.get(ip);
    if (h && now - h.t < 3600_000) {
      if (h.n >= 20) return { text: "Steady on. Twenty questions in an hour and not one filter changed. Claim your castle and we'll talk properly.", limited: true };
      h.n++;
    } else hits.set(ip, { n: 1, t: now });
    if (data.turns.filter((t) => t.role === "user").length > 6)
      return { text: "That's quite enough free counsel for one visit. Claim your castle and I'll keep a proper record of your sins.", limited: true };
    const { aiConversation } = await import("@/lib/ai.server");
    try {
      const text = await aiConversation(data.turns, { instructions: KNIGHT });
      return { text, limited: false };
    } catch {
      return { text: "My quill has snapped. Do try again in a moment.", limited: false };
    }
  });
