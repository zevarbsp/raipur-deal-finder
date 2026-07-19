import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/about" },
      { title: "About Raipur Deal — Built for the City" },
      {
        name: "description",
        content:
          "Raipur Deal is a local marketplace built by and for Raipur — connecting shoppers, sellers and service providers across Chhattisgarh's capital.",
      },
    ],
  }),
  component: () => (
    <SiteLayout>
      <article className="mx-auto max-w-3xl px-4 py-16 md:px-6">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
          About
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">
          A local marketplace, made for Raipur.
        </h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Raipur Deal is the trusted place to discover shops, book services,
          find homes, hire people and stay on top of everything happening in
          our city. We're locals first — obsessed with helping small businesses
          grow and helping neighbours find each other.
        </p>
        <h2 className="mt-12 text-xl font-bold">Our mission</h2>
        <p className="mt-3 text-base text-muted-foreground">
          Make it effortless for anyone in Raipur to find the best local option
          — whether that's a plumber at 9pm, a birthday cake, a new job or a
          weekend gig. Then extend the same trust to every city that follows.
        </p>
      </article>
    </SiteLayout>
  ),
});