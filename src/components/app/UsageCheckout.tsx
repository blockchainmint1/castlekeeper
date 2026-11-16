import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { useServerFn } from "@tanstack/react-start";
import { useCallback } from "react";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { createUsageCheckout } from "@/lib/payments.functions";

export function UsageCheckout({ priceId, returnPath }: { priceId: "usage_10" | "usage_25" | "usage_50" | "member_monthly" | "member_yearly"; returnPath?: string }) {
  const create = useServerFn(createUsageCheckout);
  const fetchClientSecret = useCallback(async () => {
    const result = await create({
      data: {
        priceId,
        environment: getStripeEnvironment(),
        returnUrl: `${window.location.origin}${returnPath ?? "/wallet?topup=success"}&session_id={CHECKOUT_SESSION_ID}`,
      },
    });
    if ("error" in result) throw new Error(result.error);
    if (!result.clientSecret) throw new Error("Checkout couldn't start");
    return result.clientSecret;
  }, [create, priceId, returnPath]);

  return (
    <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
      <EmbeddedCheckout />
    </EmbeddedCheckoutProvider>
  );
}
