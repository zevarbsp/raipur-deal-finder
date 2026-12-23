import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Raipur Deal" },
      {
        name: "description",
        content:
          "The terms that govern your use of Raipur Deal — Raipur's local marketplace for shops, deals, jobs and services.",
      },
      { property: "og:title", content: "Terms of Service — Raipur Deal" },
      { property: "og:description", content: "Terms for using Raipur Deal." },
      { property: "og:url", content: "https://raipurdeal.com/terms" },
    ],
    links: [{ rel: "canonical", href: "https://raipurdeal.com/terms" }],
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