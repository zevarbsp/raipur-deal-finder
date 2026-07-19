import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Raipur Deal" },
      {
        name: "description",
        content:
          "How Raipur Deal collects, uses and protects your data. We collect the minimum needed to help you discover local businesses.",
      },
      { property: "og:title", content: "Privacy Policy — Raipur Deal" },
      { property: "og:description", content: "How Raipur Deal handles your data." },
      { property: "og:url", content: "/privacy" },
    ],
    links: [{ rel: "canonical", href: "/privacy" }],
  }),
  component: () => (
    <SiteLayout>
      <article className="mx-auto max-w-3xl px-4 py-16 text-sm leading-relaxed text-muted-foreground md:px-6">
        <h1 className="mb-4 text-3xl font-bold text-foreground">Privacy Policy</h1>
        <p>
          This is a placeholder privacy policy for Raipur Deal. We collect the
          minimum data required to help you discover local businesses and to
          verify accounts. We never sell your data.
        </p>
      </article>
    </SiteLayout>
  ),
});