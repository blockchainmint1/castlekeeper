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
    const research = await aiText(
      `Research the residential property at "${data.address}". Find from public listings/records: year built, square footage, beds, baths, stories, lot size, roof type/age, foundation type, HVAC (number of units, fuel), water heater, pool/spa, septic vs sewer, well vs city water, sprinklers, garage, outbuildings, solar, fireplace. Also the local climate, soil (e.g. expansive clay), and regional hazards (hail, freeze, termites, hurricanes). Cite sources with URLs. Say clearly when something is unknown.`,
      { webSearch: true },
    );
    const profile = await aiJson<Profile>(
      `Address: ${data.address}\n\nResearch notes:\n${research}\n\nBuild a home profile. "items" is the list of maintainable systems/parts this home likely has (HVAC, roof, foundation, plumbing, water heater, electrical, appliances, pool, exterior, landscaping/irrigation, safety devices, etc.), 15-30 items, categories like "Heating & Cooling", "Plumbing", "Structure", "Exterior", "Appliances", "Outdoor", "Safety", "Electrical". Set included=true when the research confirms or it is near-certain; false when uncertain. In "details" say what is known (e.g. "2 units, likely 10+ years old"). Use null for unknown numbers. Only include source URLs that appear in the research notes.`,
      "home_profile",
      profileSchema,
      "You are a licensed home inspector and maintenance planner. Be factual and conservative.",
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
    );
    await sb.from("tasks").delete().eq("home_id", data.homeId).is("last_done", null);
    const rows = plan.tasks.slice(0, 80).map(({ first_due_in_days, ...t }) => ({
      ...t, home_id: data.homeId, user_id: context.userId, next_due: addDaysISO(today, first_due_in_days),
    }));
    const { error: e2 } = await sb.from("tasks").insert(rows);
    if (e2) throw new Error(e2.message);
    return { count: rows.length };
  });

export const askHelper = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { homeId: string; question: string }) => {
    const question = String(d.question ?? "").trim().slice(0, 2000);
    if (!question) throw new Error("Ask a question first.");
    return { homeId: String(d.homeId), question };
  })
  .handler(async ({ data, context }) => {
    const { aiText } = await import("@/lib/ai.server");
    const { data: home } = await context.supabase.from("homes").select("address, profile").eq("id", data.homeId).single();
    const { data: items } = await context.supabase.from("home_items").select("name,details").eq("home_id", data.homeId).eq("included", true);
    const answer = await aiText(
      `Home: ${home?.address}\nFacts: ${JSON.stringify(home?.profile ?? {})}\nSystems: ${(items ?? []).map((i) => i.name).join(", ")}\n\nHomeowner question: ${data.question}`,
      {
        webSearch: true,
        instructions:
          "You are Castle Keeper, a friendly home-maintenance expert. Give practical step-by-step help in plain English. Flag safety risks (gas, electrical, structural) and say when to call a licensed pro. Mention if the job usually needs documented proof for a home warranty. Keep it under 250 words.",
      },
    );
    return { answer };
  });
