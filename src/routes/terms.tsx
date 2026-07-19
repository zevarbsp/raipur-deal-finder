import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/terms" },{ title: "Terms of Service — Raipur Deal" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <SiteLayout>
      <article className="mx-auto max-w-3xl px-4 py-16 text-sm leading-relaxed text-muted-foreground md:px-6">
        <h1 className="mb-4 text-3xl font-bold text-foreground">Terms of Service</h1>
        <p>
          Placeholder terms for Raipur Deal. By using our platform you agree to
          transact honestly with other locals and comply with all applicable
          Indian laws.
        </p>
      </article>
    </SiteLayout>
  ),
});