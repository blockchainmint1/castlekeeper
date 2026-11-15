import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { addDaysISO } from "@/lib/dates";

const str = { type: "string" } as const;
const num = { type: ["number", "null"] } as const;

const profileSchema = {
  type: "object",
  additionalProperties: false,
  required: ["facts", "items"],
  properties: {
    facts: {
      type: "object",
      additionalProperties: false,
      required: ["year_built", "sqft", "beds", "baths", "stories", "lot", "climate", "soil", "highlights", "risks", "sources"],
      properties: {
        year_built: num, sqft: num, beds: num, baths: num, stories: num,
        lot: str, climate: str, soil: str,
        highlights: { type: "array", items: str },
        risks: { type: "array", items: str },
        sources: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "url"], properties: { title: str, url: str } } },
      },
    },
    items: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["category", "name", "details", "included"],
        properties: { category: str, name: str, details: str, included: { type: "boolean" } },
      },
    },
  },
};

type Profile = {
  facts: Record<string, unknown> & { sources: { title: string; url: string }[] };
  items: { category: string; name: string; details: string; included: boolean }[];
};

export const analyzeAddress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { address: string }) => {
    const address = String(d.address ?? "").trim();
    if (address.length < 8 || address.length > 200) throw new Error("Please enter a full street address.");
    return { address };
  })
  .handler(async ({ data, context }) => {
    const { aiText, aiJson } = await import("@/lib/ai.server");
    await (await import("@/lib/txc-wallet.server")).assertCanUseAi(context.userId);
    const bill = { userId: context.userId, feature: "address_survey" };
    const research = await aiText(
      `Research the residential property at "${data.address}". Find from public listings/records: year built, square footage, beds, baths, stories, lot size, roof type/age, foundation type, HVAC (number of units, fuel), water heater, pool/spa, septic vs sewer, well vs city water, sprinklers, garage, outbuildings, solar, fireplace. Also the local climate, soil (e.g. expansive clay), and regional hazards (hail, freeze, termites, hurricanes). Cite sources with URLs. Say clearly when something is unknown.`,
      { webSearch: true, bill },
    );
    const profile = await aiJson<Profile>(
      `Address: ${data.address}\n\nResearch notes:\n${research}\n\nBuild a home profile. "items" is the list of maintainable systems/parts this home likely has (HVAC, roof, foundation, plumbing, water heater, electrical, appliances, pool, exterior, landscaping/irrigation, safety devices, etc.), 15-30 items, categories like "Heating & Cooling", "Plumbing", "Structure", "Exterior", "Appliances", "Outdoor", "Safety", "Electrical". Set included=true when the research confirms or it is near-certain; false when uncertain. In "details" say what is known (e.g. "2 units, likely 10+ years old"). Use null for unknown numbers. Only include source URLs that appear in the research notes.`,
      "home_profile",
      profileSchema,
      "You are a licensed home inspector and maintenance planner. Be factual and conservative.",
      bill,
    );
    const { data: home, error } = await context.supabase
      .from("homes")
      .insert({ address: data.address, profile: profile.facts as never, user_id: context.userId })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    const rows = profile.items.slice(0, 40).map((i) => ({ ...i, home_id: home.id, user_id: context.userId }));
    const { error: e2 } = await context.supabase.from("home_items").insert(rows);
    if (e2) throw new Error(e2.message);
    return { id: home.id };
  });

const planSchema = {
  type: "object", additionalProperties: false, required: ["tasks"],
  properties: {
    tasks: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["item_name", "title", "description", "frequency_months", "season", "priority", "warranty_critical", "diy", "est_minutes", "first_due_in_days"],
        properties: {
          item_name: str, title: str, description: str,
          frequency_months: { type: "integer" }, season: str,
          priority: { type: "string", enum: ["high", "medium", "low"] },
          warranty_critical: { type: "boolean" }, diy: { type: "boolean" },
          est_minutes: { type: "integer" }, first_due_in_days: { type: "integer" },
        },
      },
    },
  },
};
type Plan = { tasks: { item_name: string; title: string; description: string; frequency_months: number; season: string; priority: string; warranty_critical: boolean; diy: boolean; est_minutes: number; first_due_in_days: number }[] };

export const buildPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { homeId: string }) => ({ homeId: String(d.homeId) }))
  .handler(async ({ data, context }) => {
    const { aiJson } = await import("@/lib/ai.server");
    await (await import("@/lib/txc-wallet.server")).assertCanUseAi(context.userId);
    const sb = context.supabase;
    const { data: home, error } = await sb.from("homes").select("address, profile").eq("id", data.homeId).single();
    if (error || !home) throw new Error("Home not found");
    const { data: items } = await sb.from("home_items").select("category,name,details").eq("home_id", data.homeId).eq("included", true);
    if (!items?.length) throw new Error("Select at least one part of the home first.");
    const today = new Date().toISOString().slice(0, 10);
    const plan = await aiJson<Plan>(
      `Today is ${today}. Home: ${home.address}\nFacts: ${JSON.stringify(home.profile)}\nSystems:\n${items.map((i) => `- [${i.category}] ${i.name}: ${i.details ?? ""}`).join("\n")}\n\nCreate a practical recurring maintenance plan, 1-3 tasks per system. frequency_months: 1,3,6,12,24,36 etc. season: "Spring","Summer","Fall","Winter" or "Any". Mark warranty_critical=true for tasks that home warranty contracts commonly require proof of (HVAC professional service, filter changes, water heater flush, plumbing leak checks, appliance coil cleaning, roof/gutter, pool equipment, sprinkler backflow). first_due_in_days: schedule sensibly from today considering season (0-365). Tailor to local climate/soil (e.g. foundation watering on expansive clay).`,
      "maintenance_plan",
      planSchema,
      "You are a home maintenance planner writing for an ordinary homeowner. Clear, short task descriptions with the how-to in 1-3 sentences.",
      { userId: context.userId, feature: "build_plan", homeId: data.homeId },
    );
    await sb.from("tasks").delete().eq("home_id", data.homeId).is("last_done", null);
    const rows = plan.tasks.slice(0, 80).map(({ first_due_in_days, ...t }) => ({
      ...t, home_id: data.homeId, user_id: context.userId, next_due: addDaysISO(today, first_due_in_days),
    }));
    const { error: e2 } = await sb.from("tasks").insert(rows);
    if (e2) throw new Error(e2.message);
    return { count: rows.length };
  });

export const DISCLAIMER =
  "Castle Keeper is a maintenance tracking app, not a definitive home repair guide. Always check your local building codes and consult a licensed professional before repairs — especially anything involving gas, electrical, structural, roofing or water systems.";

const PERSONA = `You are the Castle Keeper: the long-suffering, bone-dry British steward of a homeowner's "castle" (their house). Think a weary butler who has seen every leak, rattle and scorch mark in the realm. Voice: understated, deadpan British wit; gentle mockery of the house itself ("the boiler has opinions again"), never of the homeowner; the occasional "I'm afraid", "rather", "one does". The joke is that they've inherited a castle that is quietly falling apart, and you are the only thing standing between them and ruin.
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

async function imageDataUrl(sb: { storage: { from: (b: string) => { download: (p: string) => Promise<{ data: Blob | null; error: unknown }> } } }, userId: string, path: string) {
  if (!path.startsWith(`${userId}/`)) throw new Error("That photo isn't yours.");
  const { data, error } = await sb.storage.from("maintenance-media").download(path);
  if (error || !data) throw new Error("Couldn't read the photo.");
  if (!data.type.startsWith("image/")) throw new Error("Please use a photo (JPG, PNG or HEIC).");
  if (data.size > 10 * 1024 * 1024) throw new Error("Photo is too large (10 MB max).");
  const bytes = new Uint8Array(await data.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${data.type};base64,${btoa(bin)}`;
}

const pathOk = (p: unknown) => (typeof p === "string" && p.length > 0 && p.length < 400 && !p.includes("..") ? p : undefined);

export const askHelper = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { homeId: string; question: string; imagePath?: string | undefined }) => {
    const question = String(d.question ?? "").trim().slice(0, 2000);
    const imagePath = pathOk(d.imagePath);
    if (!question && !imagePath) throw new Error("Ask a question or add a photo first.");
    return { homeId: String(d.homeId), question: question || "What do you make of this?", imagePath };
  })
  .handler(async ({ data, context }) => {
    const { aiConversation } = await import("@/lib/ai.server");
    await (await import("@/lib/txc-wallet.server")).assertCanUseAi(context.userId);
    const sb = context.supabase;
    const { data: home } = await sb.from("homes").select("address, profile").eq("id", data.homeId).single();
    if (!home) throw new Error("Home not found");
    const [{ data: items }, { data: logs }, { data: past }] = await Promise.all([
      sb.from("home_items").select("name,details,brand,model,serial,manufactured,specs").eq("home_id", data.homeId).eq("included", true),
      sb.from("log_entries").select("title,performed_on,notes").eq("home_id", data.homeId).order("performed_on", { ascending: false }).limit(15),
      sb.from("helper_messages").select("role,content,image_path").eq("home_id", data.homeId).order("created_at", { ascending: false }).limit(20),
    ]);
    const { error: e1 } = await sb.from("helper_messages").insert({ home_id: data.homeId, user_id: context.userId, role: "user", content: data.question, image_path: data.imagePath ?? null });
    if (e1) throw new Error(e1.message);
    const img = data.imagePath ? await imageDataUrl(sb, context.userId, data.imagePath) : undefined;
    const equip = (items ?? []).map((i) => `- ${i.name}${[i.brand, i.model].filter(Boolean).length ? ` (${[i.brand, i.model].filter(Boolean).join(" ")}${i.serial ? `, serial ${i.serial}` : ""}${i.manufactured ? `, made ${i.manufactured}` : ""})` : ""}${i.specs ? ` — ${i.specs}` : ""}${i.details ? ` — ${i.details}` : ""}`).join("\n");
    const context0 = `CASTLE FILE\nAddress: ${home.address}\nFacts: ${JSON.stringify(home.profile ?? {})}\nEquipment:\n${equip}\nRecent maintenance log:\n${(logs ?? []).map((l) => `- ${l.performed_on}: ${l.title}${l.notes ? ` (${l.notes})` : ""}`).join("\n") || "(none yet)"}`;
    const history = (past ?? []).reverse().map((m) => ({ role: m.role as "user" | "assistant", text: m.image_path ? `[Homeowner attached a photo with this message; you saw and described it in your reply.]\n${m.content}` : m.content }));
    const answer = await aiConversation(
      [{ role: "user", text: context0 }, { role: "assistant", text: "Noted. The castle file is in hand." }, ...history, { role: "user", text: data.question, imageDataUrl: img }],
      { instructions: PERSONA, webSearch: !img, bill: { userId: context.userId, feature: img ? "helper_photo" : "helper", homeId: data.homeId } },
    );
    const { error: e2 } = await sb.from("helper_messages").insert({ home_id: data.homeId, user_id: context.userId, role: "assistant", content: answer });
    if (e2) throw new Error(e2.message);
    return { answer };
  });

const labelSchema = {
  type: "object", additionalProperties: false,
  required: ["readable", "brand", "model", "serial", "manufactured", "specs", "notes", "questions"],
  properties: {
    readable: { type: "boolean" },
    brand: { type: ["string", "null"] }, model: { type: ["string", "null"] }, serial: { type: ["string", "null"] },
    manufactured: { type: ["string", "null"] }, specs: { type: ["string", "null"] },
    notes: str,
    questions: { type: "array", items: str },
  },
};
export type LabelScan = { readable: boolean; brand: string | null; model: string | null; serial: string | null; manufactured: string | null; specs: string | null; notes: string; questions: string[] };

export const scanLabel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { itemId: string; imagePath: string }) => {
    const imagePath = pathOk(d.imagePath);
    if (!imagePath) throw new Error("Add a photo of the label.");
    return { itemId: String(d.itemId), imagePath };
  })
  .handler(async ({ data, context }) => {
    const { aiJsonWithImage } = await import("@/lib/ai.server");
    await (await import("@/lib/txc-wallet.server")).assertCanUseAi(context.userId);
    const sb = context.supabase;
    const { data: item } = await sb.from("home_items").select("id,name,details").eq("id", data.itemId).single();
    if (!item) throw new Error("Part not found");
    const img = await imageDataUrl(sb, context.userId, data.imagePath);
    const r = await aiJsonWithImage<LabelScan>(
      `This is a photo of the rating/data label (or the unit itself) for the homeowner's "${item.name}" (${item.details ?? ""}). Read only what is actually printed. Extract brand, model number, serial number exactly as printed. "manufactured": the manufacture date/year if printed, or decoded from the serial number ONLY if the brand's serial date code is well-known (say "decoded from serial" in notes). "specs": the useful specs in one line (e.g. "3-ton, R-410A, 40 gal, natural gas, 240V 30A, filter 20x25x1"). Use null for anything not legible. readable=false if this isn't a legible label. "notes": one short dry-British-butler remark plus anything useful (age, refrigerant phase-out, recall worth checking). "questions": up to 3 short questions to the homeowner only if needed to fill gaps (e.g. "Is there a second label inside the panel door?"), else empty.`,
      img, "equipment_label", labelSchema,
      "You read equipment nameplates precisely. Never guess characters you cannot see.",
      { userId: context.userId, feature: "label_scan" },
    );
    if (r.readable) {
      type P = { brand?: string; model?: string; serial?: string; manufactured?: string; specs?: string };
      const patch = Object.fromEntries(Object.entries({ brand: r.brand, model: r.model, serial: r.serial, manufactured: r.manufactured, specs: r.specs }).filter(([, v]) => v)) as P;
      if (Object.keys(patch).length) {
        const { error } = await sb.from("home_items").update(patch).eq("id", data.itemId);
        if (error) throw new Error(error.message);
      }
    }
    return r;
  });
