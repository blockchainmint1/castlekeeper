import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type Stripe from "stripe";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type CheckoutSessionResult = { clientSecret: string } | { error: string };

export const createUsageCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      // Cards only ever buy TXC credit packs; membership is deducted from the balance.
      priceId: z.enum(["usage_10", "usage_25", "usage_50"]),
      environment: z.enum(["sandbox", "live"]),
      returnUrl: z.string().url(),
    }).parse(d),
  )
  .handler(async ({ data, context }): Promise<CheckoutSessionResult> => {
    const { createStripeClient, getStripeErrorMessage } = await import("@/lib/stripe.server");
    try {
      const stripe = createStripeClient(data.environment);
      const userId = context.userId;
      const { data: u } = await context.supabase.auth.getUser();
      const email = u.user?.email ?? undefined;

      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      const price = prices.data[0];
      if (!price) throw new Error("Price not found");
      const productId = typeof price.product === "string" ? price.product : price.product.id;
      const product = await stripe.products.retrieve(productId);

      // Resolve or create a customer carrying userId (searchable later).
      let customerId: string | undefined;
      const found = await stripe.customers.search({ query: `metadata['userId']:'${userId}'`, limit: 1 });
      if (found.data[0]) customerId = found.data[0].id;
      else if (email) {
        const existing = await stripe.customers.list({ email, limit: 1 });
        const c = existing.data[0];
        if (c) {
          if (c.metadata?.["userId"] !== userId) await stripe.customers.update(c.id, { metadata: { ...c.metadata, userId } });
          customerId = c.id;
        }
      }
      if (!customerId) {
        customerId = (await stripe.customers.create({ ...(email && { email }), metadata: { userId } })).id;
      }

      const recurring = price.type === "recurring";
      const session = await stripe.checkout.sessions.create({
        line_items: [{ price: price.id, quantity: 1 }],
        mode: recurring ? "subscription" : "payment",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        customer: customerId,
        ...(recurring ? { subscription_data: { metadata: { userId } } } : { payment_intent_data: { description: product.name } }),
        // Plain Stripe checkout (not sold through Link): tax calculated & collected only.
        // The test account has no head-office tax address, so tax runs in live only.
        ...(data.environment === "live" && {
          automatic_tax: { enabled: true },
          customer_update: { address: "auto" },
        }),
        metadata: { userId, priceId: data.priceId, managed_payments: "false" },
      } as Stripe.Checkout.SessionCreateParams);
      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

export const createPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ environment: z.enum(["sandbox", "live"]), returnUrl: z.string().url() }).parse(d))
  .handler(async ({ data, context }): Promise<{ url: string } | { error: string }> => {
    const { data: sub } = await context.supabase.from("subscriptions").select("stripe_customer_id")
      .eq("user_id", context.userId).eq("environment", data.environment)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!sub?.stripe_customer_id) return { error: "No membership found." };
    const { createStripeClient, getStripeErrorMessage } = await import("@/lib/stripe.server");
    try {
      const portal = await createStripeClient(data.environment).billingPortal.sessions.create({ customer: sub.stripe_customer_id, return_url: data.returnUrl });
      return { url: portal.url };
    } catch (e) { return { error: getStripeErrorMessage(e) }; }
  });
