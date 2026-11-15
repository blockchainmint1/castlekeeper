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
  .inputValidator((d: { address: string; occupancy?: "own" | "rent" | undefined }) => {
    const address = String(d.address ?? "").trim();
    if (address.length < 8 || address.length > 200) throw new Error("Please enter a full street address.");
    return { address, occupancy: d.occupancy === "rent" ? ("rent" as const) : ("own" as const) };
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
      .insert({ address: data.address, occupancy: data.occupancy, profile: profile.facts as never, user_id: context.userId })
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
    const { data: home, error } = await sb.from("homes").select("address, profile, occupancy, lease").eq("id", data.homeId).single();
    if (error || !home) throw new Error("Home not found");
    const renter = home.occupancy === "rent" ? `\n\nThis person RENTS. Only include tasks a tenant can and should do (filters, smoke alarms, drains, cleaning, reporting leaks, yard care if theirs). Never schedule work that is the landlord's job or that a lease typically forbids; set warranty_critical=false. Duties already covered by the lease schedule (skip duplicates): ${JSON.stringify(((home.lease as { tenant_duties?: { title: string }[] } | null)?.tenant_duties ?? []).map((d) => d.title))}` : "";
    const { data: items } = await sb.from("home_items").select("category,name,details").eq("home_id", data.homeId).eq("included", true);
    if (!items?.length) throw new Error("Select at least one part of the home first.");
    const today = new Date().toISOString().slice(0, 10);
    const plan = await aiJson<Plan>(
      `Today is ${today}. Home: ${home.address}\nFacts: ${JSON.stringify(home.profile)}\nSystems:\n${items.map((i) => `- [${i.category}] ${i.name}: ${i.details ?? ""}`).join("\n")}\n\nCreate a practical recurring maintenance plan, 1-3 tasks per system. frequency_months: 1,3,6,12,24,36 etc. season: "Spring","Summer","Fall","Winter" or "Any". Mark warranty_critical=true for tasks that home warranty contracts commonly require proof of (HVAC professional service, filter changes, water heater flush, plumbing leak checks, appliance coil cleaning, roof/gutter, pool equipment, sprinkler backflow). first_due_in_days: schedule sensibly from today considering season (0-365). Tailor to local climate/soil (e.g. foundation watering on expansive clay).${renter}`,
      "maintenance_plan",
      planSchema,
      "You are a home maintenance planner writing for an ordinary homeowner. Clear, short task descriptions with the how-to in 1-3 sentences.",
      { userId: context.userId, feature: "build_plan", homeId: data.homeId },
    );
    await sb.from("tasks").delete().eq("home_id", data.homeId).eq("lease_required", false).is("last_done", null);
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
    const { data: home } = await sb.from("homes").select("address, profile, occupancy, lease").eq("id", data.homeId).single();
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
    const leaseNote = home.occupancy === "rent" ? `\nThe homeowner is a RENTER. Always distinguish what is the tenant's job vs the landlord's under their lease, and warn when DIY work could breach the lease. Lease breakdown: ${JSON.stringify(home.lease ?? "not uploaded yet")}` : "";
    const context0 = `CASTLE FILE\nAddress: ${home.address}${leaseNote}\nFacts: ${JSON.stringify(home.profile ?? {})}\nEquipment:\n${equip}\nRecent maintenance log:\n${(logs ?? []).map((l) => `- ${l.performed_on}: ${l.title}${l.notes ? ` (${l.notes})` : ""}`).join("\n") || "(none yet)"}`;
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

const duty = {
  type: "object", additionalProperties: false,
  required: ["title", "detail", "clause", "frequency_months", "cost_risk"],
  properties: {
    title: str, detail: str,
    clause: { type: "string", description: "Section number and a short exact quote from the lease" },
    frequency_months: { type: ["integer", "null"], description: "Recurring interval if the duty repeats, else null" },
    cost_risk: { type: "string", enum: ["high", "medium", "low"] },
  },
};
const leaseSchema = {
  type: "object", additionalProperties: false,
  required: ["is_lease", "summary", "lease_start", "lease_end", "rent", "tenant_duties", "landlord_duties", "notice_rules", "move_out", "red_flags", "unclear"],
  properties: {
    is_lease: { type: "boolean" },
    summary: str,
    lease_start: { type: ["string", "null"] }, lease_end: { type: ["string", "null"] }, rent: { type: ["string", "null"] },
    tenant_duties: { type: "array", items: duty },
    landlord_duties: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "clause"], properties: { title: str, clause: str } } },
    notice_rules: { type: "array", items: str },
    move_out: { type: "array", items: str },
    red_flags: { type: "array", items: str },
    unclear: { type: "array", items: str },
  },
};
export type LeaseDuty = { title: string; detail: string; clause: string; frequency_months: number | null; cost_risk: "high" | "medium" | "low" };
export type LeaseBreakdown = {
  is_lease: boolean; summary: string; lease_start: string | null; lease_end: string | null; rent: string | null;
  tenant_duties: LeaseDuty[]; landlord_duties: { title: string; clause: string }[];
  notice_rules: string[]; move_out: string[]; red_flags: string[]; unclear: string[];
};

export const analyzeLease = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { homeId: string; leasePath: string }) => {
    const leasePath = pathOk(d.leasePath);
    if (!leasePath) throw new Error("Upload your lease first.");
    return { homeId: String(d.homeId), leasePath };
  })
  .handler(async ({ data, context }) => {
    const { aiJsonWithFile } = await import("@/lib/ai.server");
    await (await import("@/lib/txc-wallet.server")).assertCanUseAi(context.userId);
    const sb = context.supabase;
    if (!data.leasePath.startsWith(`${context.userId}/`)) throw new Error("That file isn't yours.");
    const { data: home } = await sb.from("homes").select("id, address").eq("id", data.homeId).single();
    if (!home) throw new Error("Home not found");
    const { data: blob, error } = await sb.storage.from("maintenance-media").download(data.leasePath);
    if (error || !blob) throw new Error("Couldn't read the lease file.");
    const mime = blob.type || "application/pdf";
    if (!(mime === "application/pdf" || mime.startsWith("image/"))) throw new Error("Please upload the lease as a PDF or photo.");
    if (blob.size > 20 * 1024 * 1024) throw new Error("Lease file is too large (20 MB max).");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const lease = await aiJsonWithFile<LeaseBreakdown>(
      `This is the residential lease for ${home.address}. Read it fully, as a careful tenant's advocate. Extract:
- tenant_duties: everything the TENANT must do or pay for to stay out of default or avoid repair charges (e.g. replace HVAC filters, test smoke alarms, yard care, pest control, drain clogs, appliance damage, winterizing pipes, reporting leaks within X days, renter's insurance, no-alterations rules). Include recurring ones with frequency_months. cost_risk = how expensive it gets if ignored.
- landlord_duties: what the landlord is responsible for.
- notice_rules: deadlines for notifying the landlord (repairs, move-out, renewal).
- move_out: move-out cleaning/condition requirements and deposit deductions.
- red_flags: unusual or costly clauses the tenant should question (e.g. tenant pays all repairs under $X, HVAC replacement on tenant).
- unclear: anything ambiguous worth asking the landlord.
Every duty must cite the clause (section number + short exact quote). Never invent clauses; if the lease is silent, say so in "unclear". is_lease=false if this isn't a lease. summary: 2-3 sentences, plain English, with one dry British-steward remark. Never mention field names or schema terms in any text.`,
      { dataUrl: `data:${mime};base64,${btoa(bin)}`, mime, filename: "lease.pdf" },
      "lease_breakdown", leaseSchema,
      "You are a meticulous tenant-side lease reviewer. You are not a lawyer and do not give legal advice. Quote only what is in the document.",
      { userId: context.userId, feature: "lease_review", homeId: data.homeId },
    );
    if (!lease.is_lease) throw new Error("That doesn't look like a lease, I'm afraid. Try the full signed lease PDF.");
    const { error: e1 } = await sb.from("homes").update({ occupancy: "rent", lease_path: data.leasePath, lease: lease as never }).eq("id", data.homeId);
    if (e1) throw new Error(e1.message);
    await sb.from("tasks").delete().eq("home_id", data.homeId).eq("lease_required", true).is("last_done", null);
    const today = new Date().toISOString().slice(0, 10);
    const rows = lease.tenant_duties.filter((t) => t.frequency_months && t.frequency_months > 0).slice(0, 40).map((t) => ({
      home_id: data.homeId, user_id: context.userId, title: t.title, description: t.detail, item_name: "Lease",
      frequency_months: t.frequency_months!, season: "Any", priority: t.cost_risk, warranty_critical: false, diy: true,
      lease_required: true, lease_clause: t.clause, next_due: addDaysISO(today, Math.min(30, t.frequency_months! * 15)),
    }));
    if (rows.length) {
      const { error: e2 } = await sb.from("tasks").insert(rows);
      if (e2) throw new Error(e2.message);
    }
    return { duties: lease.tenant_duties.length, tasks: rows.length };
  });
