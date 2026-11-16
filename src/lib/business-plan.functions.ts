import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertPlanAccess } from "@/lib/plan-access";

export const getBusinessPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error) throw new Error("Couldn't verify access to this plan.");
    assertPlanAccess(data);
    const { businessPlan } = await import("@/lib/business-plan.server");
    return { markdown: businessPlan };
  });