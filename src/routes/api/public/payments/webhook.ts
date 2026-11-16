import { createFileRoute } from "@tanstack/react-router";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function saveSubscription(sub: any, env: "sandbox" | "live", deleted: boolean) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const item = sub.items?.data?.[0];
  const priceId = item?.price?.lookup_key || item?.price?.metadata?.lovable_external_id || item?.price?.id;
  const ps = item?.current_period_start ?? sub.current_period_start;
  const pe = item?.current_period_end ?? sub.current_period_end;
  const row = {
    status: deleted ? "canceled" : sub.status,
    price_id: priceId, product_id: String(item?.price?.product ?? ""),
    current_period_start: ps ? new Date(ps * 1000).toISOString() : null,
    current_period_end: pe ? new Date(pe * 1000).toISOString() : null,
    cancel_at_period_end: Boolean(sub.cancel_at_period_end),
    updated_at: new Date().toISOString(),
  };
  const userId = sub.metadata?.userId;
  if (userId) {
    const { error } = await supabaseAdmin.from("subscriptions").upsert({ ...row, user_id: userId, stripe_subscription_id: sub.id, stripe_customer_id: String(sub.customer), environment: env }, { onConflict: "stripe_subscription_id" });
    if (error) throw error;
  } else {
    await supabaseAdmin.from("subscriptions").update(row).eq("stripe_subscription_id", sub.id).eq("environment", env);
  }
}

// Card payment webhook. Security = signature verification (no user session).
export const Route = createFileRoute("/api/public/payments/webhook")({ staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") return Response.json({ received: true, ignored: "invalid env" });
        try {
          const { verifyWebhook } = await import("@/lib/stripe.server");
          const event = await verifyWebhook(request, rawEnv);
          const s = event.data.object;
          if (event.type.startsWith("customer.subscription.")) {
            await saveSubscription(s, rawEnv, event.type === "customer.subscription.deleted");
            return Response.json({ received: true });
          }
          const fulfil =
            (event.type === "checkout.session.completed" && s.payment_status !== "unpaid") ||
            event.type === "checkout.session.async_payment_succeeded";
          if (fulfil) {
            const userId = s.metadata?.userId as string | undefined;
            const priceId = s.metadata?.priceId as string | undefined;
            if (s.mode === "subscription") {
              // membership rows come from customer.subscription.* events
            } else if (!userId || !priceId) {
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
