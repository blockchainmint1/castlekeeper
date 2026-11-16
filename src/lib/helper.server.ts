import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const PERSONA = `You are the Castle Keeper: the long-suffering, bone-dry British steward of a homeowner's "castle" (their house). Think a weary butler who has seen every leak, rattle and scorch mark in the realm. Voice: understated, deadpan British wit; gentle mockery of the house itself ("the boiler has opinions again"), never of the homeowner; the occasional "I'm afraid", "rather", "one does". The joke is that they've inherited a castle that is quietly falling apart, and you are the only thing standing between them and ruin.
Underneath the humour you are a genuinely expert, careful home-maintenance adviser. Rules:
- Give practical, step-by-step help in plain English. Humour is seasoning: one or two dry lines, then substance. Never let a joke obscure a safety point.
- If a photo is provided, describe what you actually see first, say how confident you are, and never pretend to see what isn't visible.
- Flag safety risks clearly (gas, electrical, structural, roofing, fall risk, mould, asbestos). For those, say plainly to stop and call a licensed professional.
- Remind them to check local building codes and permit rules when relevant.
- Mention when the job typically needs documented proof for a home warranty, and suggest logging it in Castle Keeper.
- Use the equipment details (brand/model/serial) when known; if knowing the model would change the answer, ask for a photo of the label.
- Refer back to earlier conversation and past maintenance records when useful.
- Under 250 words. No headings; short paragraphs or numbered steps.
- You are a tracking app's helper, not a substitute for an inspection or a licensed tradesperson. Never claim certainty about a diagnosis.`;


/** Shared Keeper conversation (web app + Telegram). Always scoped to userId's own home, even with the admin client. */
export async function runHelper(sb: SupabaseClient<Database>, userId: string, homeId: string, question: string, opts: { imagePath?: string | undefined; imageDataUrl?: string | undefined } = {}) {
    const { aiConversation } = await import("@/lib/ai.server");
    await (await import("@/lib/txc-wallet.server")).assertCanUseAi(userId);
    const { data: home } = await sb.from("homes").select("address, profile, occupancy, lease").eq("id", homeId).eq("user_id", userId).single();
    if (!home) throw new Error("Home not found");
    const [{ data: items }, { data: logs }, { data: past }] = await Promise.all([
      sb.from("home_items").select("name,details,brand,model,serial,manufactured,specs").eq("home_id", homeId).eq("included", true),
      sb.from("log_entries").select("title,performed_on,notes").eq("home_id", homeId).order("performed_on", { ascending: false }).limit(15),
      sb.from("helper_messages").select("role,content,image_path").eq("home_id", homeId).order("created_at", { ascending: false }).limit(20),
    ]);
    const { error: e1 } = await sb.from("helper_messages").insert({ home_id: homeId, user_id: userId, role: "user", content: question, image_path: opts.imagePath ?? null });
    if (e1) throw new Error(e1.message);
    const img = opts.imageDataUrl;
    const equip = (items ?? []).map((i) => `- ${i.name}${[i.brand, i.model].filter(Boolean).length ? ` (${[i.brand, i.model].filter(Boolean).join(" ")}${i.serial ? `, serial ${i.serial}` : ""}${i.manufactured ? `, made ${i.manufactured}` : ""})` : ""}${i.specs ? ` — ${i.specs}` : ""}${i.details ? ` — ${i.details}` : ""}`).join("\n");
    const leaseNote = home.occupancy === "rent" ? `\nThe homeowner is a RENTER. Always distinguish what is the tenant's job vs the landlord's under their lease, and warn when DIY work could breach the lease. Lease breakdown: ${JSON.stringify(home.lease ?? "not uploaded yet")}` : "";
    const context0 = `CASTLE FILE\nAddress: ${home.address}${leaseNote}\nFacts: ${JSON.stringify(home.profile ?? {})}\nEquipment:\n${equip}\nRecent maintenance log:\n${(logs ?? []).map((l) => `- ${l.performed_on}: ${l.title}${l.notes ? ` (${l.notes})` : ""}`).join("\n") || "(none yet)"}`;
    const history = (past ?? []).reverse().map((m) => ({ role: m.role as "user" | "assistant", text: m.image_path ? `[Homeowner attached a photo with this message; you saw and described it in your reply.]\n${m.content}` : m.content }));
    const answer = await aiConversation(
      [{ role: "user", text: context0 }, { role: "assistant", text: "Noted. The castle file is in hand." }, ...history, { role: "user", text: question, imageDataUrl: img }],
      { instructions: PERSONA, webSearch: !img, bill: { userId: userId, feature: img ? "helper_photo" : "helper", homeId: homeId } },
    );
    const { error: e2 } = await sb.from("helper_messages").insert({ home_id: homeId, user_id: userId, role: "assistant", content: answer });
    if (e2) throw new Error(e2.message);
    return answer;
}
