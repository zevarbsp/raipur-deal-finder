import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { AnalyticsPreferences } from "@/components/analytics/WebsiteAnalytics";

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
      { property: "og:url", content: "https://raipurdeal.com/privacy" },
    ],
    links: [{ rel: "canonical", href: "https://raipurdeal.com/privacy" }],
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
        <h2 className="mt-6 text-xl font-semibold text-foreground">Optional analytics</h2>
        <p className="mt-2">If you choose to allow analytics, Raipur Deal uses Google Analytics 4 to measure visits to public site sections. Google may use cookies and device or browser information for measurement. We do not send search terms, private account URLs, customer contact details, or order form data as analytics events. Advertising personalization is disabled. You can change your preference at any time.</p>
        <AnalyticsPreferences />
      </article>
    </SiteLayout>
  ),
});