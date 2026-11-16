import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Scheduled hourly: email digests at each member's chosen day/hour.
export const Route = createFileRoute("/api/public/email/digest")({ staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { sendEmailDigests } = await import("@/lib/email.server");
        return Response.json(await sendEmailDigests());
      },
    },
  },
});
