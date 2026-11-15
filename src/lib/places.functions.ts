import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Address suggestions from Google Places (New) via the connector gateway. Signed-in only, US addresses.
export const suggestAddresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ input: z.string().trim().min(3).max(200), sessionToken: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const lk = process.env["LOVABLE_API_KEY"], gk = process.env["GOOGLE_MAPS_API_KEY"];
    if (!lk || !gk) throw new Error("Address suggestions aren't configured.");
    const r = await fetch("https://connector-gateway.lovable.dev/google_maps/places/v1/places:autocomplete", {
      method: "POST",
      headers: { Authorization: `Bearer ${lk}`, "X-Connection-Api-Key": gk, "Content-Type": "application/json",
        "X-Goog-FieldMask": "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text" },
      body: JSON.stringify({ input: data.input, sessionToken: data.sessionToken, includedRegionCodes: ["us"], includedPrimaryTypes: ["street_address", "premise", "subpremise"] }),
    });
    if (!r.ok) { console.error("places autocomplete", r.status, await r.text()); return [] as { id: string; text: string }[]; }
    const j = (await r.json()) as { suggestions?: { placePrediction?: { placeId: string; text: { text: string } } }[] };
    return (j.suggestions ?? []).flatMap((s) => s.placePrediction ? [{ id: s.placePrediction.placeId, text: s.placePrediction.text.text }] : []).slice(0, 5);
  });
