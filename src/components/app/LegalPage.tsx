import type { ReactNode } from "react";
import { Brand } from "@/components/app/Brand";
import { Footer } from "@/components/app/Footer";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto max-w-3xl px-6 py-4"><Brand /></div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <h1 className="font-display text-4xl font-bold">{title}</h1>
        <div className="mt-8 space-y-8 text-sm leading-relaxed text-foreground/90 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_p]:text-muted-foreground [&_li]:text-muted-foreground">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
