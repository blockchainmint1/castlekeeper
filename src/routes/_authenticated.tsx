import { createFileRoute, Outlet, useNavigate, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "@/components/app/Brand";
import { Footer } from "@/components/app/Footer";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({ staticData: { sitemap: "exclude-subtree" }, ssr: false, component: Layout });

function Layout() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  useEffect(() => { if (!loading && !user) nav({ to: "/auth" }); }, [loading, user, nav]);
  if (!user) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;
  return (
    <div className="min-h-screen">
      <header className="no-print border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Brand />
          <nav className="flex flex-wrap items-center gap-4 text-sm">
            <Link to="/homes" className="text-muted-foreground hover:text-foreground">My homes</Link>
            <Link to="/wallet" className="text-muted-foreground hover:text-foreground">Treasury</Link>
            <Link to="/settings" className="text-muted-foreground hover:text-foreground">Settings</Link>
            <Button variant="ghost" size="sm" onClick={() => { try { localStorage.setItem("hm-signed-out", "1"); } catch { /* ignore */ } supabase.auth.signOut(); }}>Sign out</Button>
          </nav>
        </div>
      </header>
      <Outlet />
      <Footer />
    </div>
  );
}
