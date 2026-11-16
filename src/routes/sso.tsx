import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { redeemHonestTicket } from "@/lib/honest-sso.functions";

export const Route = createFileRoute("/sso")({ staticData: { sitemap: false },
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { token?: string | undefined } => ({ token: typeof s["token"] === "string" ? s["token"] : undefined }),
  head: () => ({ meta: [{ title: "Signing you in — Castle Keeper" }, { name: "description", content: "Finishing your honest.money sign-in." }, { property: "og:title", content: "Signing you in — Castle Keeper" }, { property: "og:description", content: "Finishing your honest.money sign-in." }, { name: "robots", content: "noindex,nofollow" }] }),
  component: SsoReturn,
});

function SsoReturn() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!token) { setError("Missing sign-in ticket."); return; }
    (async () => {
      const r = await redeemHonestTicket({ data: { token } }).catch(() => null);
      if (!r?.ok) { setError(r?.error ?? "Sign-in failed. Please try again."); return; }
      const t = (r.vtype === "signup" ? "signup" : "magiclink") as "signup" | "magiclink";
      let { error: e } = await supabase.auth.verifyOtp({ token_hash: r.tokenHash, type: t });
      if (e) ({ error: e } = await supabase.auth.verifyOtp({ token_hash: r.tokenHash, type: "email" }));
      if (e) { setError("Sign-in failed. Please try again."); return; }
      try { localStorage.removeItem("hm-signed-out"); } catch { /* ignore */ }
      let pending: string | null = null;
      try { pending = localStorage.getItem("ck_pending_transfer"); } catch { /* ignore */ }
      const household = localStorage.getItem("ck_pending_household");
      if (household && /^[A-Za-z0-9_-]{20,64}$/.test(household)) navigate({ to: "/household/$token", params: { token: household }, replace: true });
      else if (pending) navigate({ to: "/transfer/$token", params: { token: pending }, replace: true });
      else navigate({ to: "/homes", replace: true });
    })();
  }, [token, navigate]);
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
      {error ? (<div><p>{error}</p><a href="/auth" className="mt-4 inline-block text-sm text-primary underline">Back to sign-in</a></div>)
        : <p className="text-muted-foreground">Opening the castle gates with honest.money…</p>}
    </main>
  );
}
