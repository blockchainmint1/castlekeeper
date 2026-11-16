import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Scheduled daily: Telegram upkeep reminders and low-balance warnings.
export const Route = createFileRoute("/api/public/telegram/remind")({ staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { sendReminders } = await import("@/lib/telegram-bot.server");
        return Response.json(await sendReminders());
      },
    },
  },
});
