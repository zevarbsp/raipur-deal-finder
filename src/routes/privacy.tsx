import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/privacy" },{ title: "Privacy Policy — Raipur Deal" }, { name: "robots", content: "noindex" }],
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