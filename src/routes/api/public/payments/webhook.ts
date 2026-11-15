import { createFileRoute } from "@tanstack/react-router";

// Card payment webhook. Security = signature verification (no user session).
export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") return Response.json({ received: true, ignored: "invalid env" });
        try {
          const { verifyWebhook } = await import("@/lib/stripe.server");
          const event = await verifyWebhook(request, rawEnv);
          const s = event.data.object;
          const fulfil =
            (event.type === "checkout.session.completed" && s.payment_status !== "unpaid") ||
            event.type === "checkout.session.async_payment_succeeded";
          if (fulfil) {
            const userId = s.metadata?.userId as string | undefined;
            const priceId = s.metadata?.priceId as string | undefined;
            if (!userId || !priceId) {
              console.warn("card purchase missing userId/priceId", s.id);
            } else {
              const { recordCardPurchase } = await import("@/lib/txc-wallet.server");
              await recordCardPurchase({ userId, transactionId: s.id, priceId, environment: rawEnv });
            }
          }
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
