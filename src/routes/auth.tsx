import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/app/Brand";

export const Route = createFileRoute("/auth")({ staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Sign in — Castle Keeper" }, { name: "description", content: "Sign in to your Castle Keeper home log." }, { property: "og:title", content: "Sign in — Castle Keeper" }, { property: "og:description", content: "Sign in to your Castle Keeper home log." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { if (data.user) nav({ to: "/homes" }); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { if (s) nav({ to: "/homes" }); });
    return () => data.subscription.unsubscribe();
  }, [nav]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-8 shadow-card">
        <Brand />
        <h1 className="mt-6 text-2xl font-bold">Welcome to the castle</h1>
        <Button type="button" className="mt-6 w-full" onClick={() => {
          let prompt = "";
          try { if (localStorage.getItem("hm-signed-out")) prompt = "&prompt=login"; } catch { /* ignore */ }
          window.location.href = `https://honest.money/sso-login?return_to=${encodeURIComponent(window.location.origin + "/sso")}${prompt}`;
        }}>Sign in with honest.money</Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">or <a href="https://honest.money/join" className="text-primary underline underline-offset-2">create an HME profile</a></p>
      </div>
    </div>
  );
}
