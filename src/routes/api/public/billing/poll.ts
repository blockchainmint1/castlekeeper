import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Scheduled job: credit TXC deposits, post monthly home-plan charges, settle charges on-chain, retry card payouts.
export const Route = createFileRoute("/api/public/billing/poll")({ staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const w = await import("@/lib/txc-wallet.server");
        const scan = await w.scanDeposits();
        const plans = await w.chargeHomePlans();
        const memberships = await w.renewTxcMemberships().catch(() => ({ renewed: 0, lapsed: 0 }));
        const payouts = await w.retryCardPayouts().catch(() => ({ attempted: 0 }));
        const settle = await w.settleCharges().catch((e) => ({ settled: 0, txids: [], errors: [String(e)] }));
        return Response.json({ scan, plans, memberships, payouts, settled: settle.settled, errors: settle.errors.length });
      },
    },
  },
});
