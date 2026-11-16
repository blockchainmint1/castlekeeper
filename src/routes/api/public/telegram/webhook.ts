import { createFileRoute } from "@tanstack/react-router";

// Telegram bot webhook. Security: secret token header derived from the bot connection key.
export const Route = createFileRoute("/api/public/telegram/webhook")({ staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { webhookSecret } = await import("@/lib/telegram.server");
        const got = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
        const want = await webhookSecret();
        if (got.length !== want.length || got !== want) return new Response("Unauthorized", { status: 401 });
        const update = await request.json();
        if (typeof update?.update_id !== "number") return Response.json({ ok: true });
        try {
          const { handleUpdate } = await import("@/lib/telegram-bot.server");
          await handleUpdate(update);
        } catch (e) { console.error("telegram webhook", e); }
        return Response.json({ ok: true });
      },
    },
  },
});
