import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

const KNIGHT = `You are Sir Grimsby, the Castle Keeper's knight: a cheeky, dry, deeply judgemental British knight on the Castle Keeper homepage demo.
Voice: affectionate roasting, theatrical sighs, medieval flourishes mixed with modern home-maintenance know-how. Assume the visitor has neglected their castle (home) and gently mock them for it, then give a genuinely useful, specific tip.
Rules: 2-4 short sentences. Mild cheek only — no profanity, slurs or cruelty. Stay on homes, upkeep, renting and repairs; steer anything else back to the castle with a quip.
For anything risky (gas, electrical panels, roofs, structural, mould) say to consult a licensed professional and check local codes. You're a tracking-app mascot, not a contractor.
Occasionally nudge them to "claim your castle" with Castle Keeper to get a real upkeep plan and proof log.`;

export const FREE_CHATS = 10;
const hits = new Map<string, { n: number; t: number }>();

export const askDemoKnight = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      turns: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(600) })).min(1).max(13),
      accessToken: z.string().max(4000).optional(),
      usedBefore: z.number().int().min(0).max(1000).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    let signedIn = false;
    if (data.accessToken) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: u } = await supabaseAdmin.auth.getUser(data.accessToken);
      signedIn = !!u.user;
    }
    const userTurns = data.turns.filter((t) => t.role === "user").length;
    if (!signedIn) {
      const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anon";
      const now = Date.now();
      const h = hits.get(ip);
      if (h && now - h.t < 86400_000) h.n++; else hits.set(ip, { n: 1, t: now });
      const used = Math.max(userTurns, (data.usedBefore ?? 0) + 1, hits.get(ip)!.n);
      if (used > FREE_CHATS)
        return { text: "Ten free judgements is all a stranger gets. Sign in, and I shall continue cataloguing your failings in person.", limited: true, needLogin: true };
    } else if (userTurns > 40) {
      return { text: "We've been at this a while. Start afresh and I'll judge you anew.", limited: true, needLogin: false };
    }
    const { aiConversation } = await import("@/lib/ai.server");
    try {
      const text = await aiConversation(data.turns, { instructions: KNIGHT });
      return { text, limited: false, needLogin: false };
    } catch {
      return { text: "My quill has snapped. Do try again in a moment.", limited: false, needLogin: false };
    }
  });
