import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Mail, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/contact" },
      { title: "Contact Raipur Deal" },
      { name: "description", content: "Get in touch with the Raipur Deal team." },
    ],
  }),
  component: () => (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-16 md:px-6">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
          Contact
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">
          We'd love to hear from you.
        </h1>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <a
            href="mailto:hello@raipurdeal.in"
            className="flex items-center gap-3 rounded-2xl border border-border bg-card p-5 hover:shadow-sm"
          >
            <Mail className="size-5 text-accent" aria-hidden />
            <div>
              <p className="font-semibold">Email</p>
              <p className="text-sm text-muted-foreground">hello@raipurdeal.in</p>
            </div>
          </a>
          <a
            href="https://wa.me/919999999999"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-border bg-card p-5 hover:shadow-sm"
          >
            <MessageCircle className="size-5 text-accent" aria-hidden />
            <div>
              <p className="font-semibold">WhatsApp</p>
              <p className="text-sm text-muted-foreground">Chat with our team</p>
            </div>
          </a>
        </div>
      </div>
    </SiteLayout>
  ),
});