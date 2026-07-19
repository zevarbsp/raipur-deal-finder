import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/jobs")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/jobs" },
      { title: "Jobs & Careers in Raipur | Raipur Deal" },
      {
        name: "description",
        content:
          "Discover new openings across Raipur — full-time, part-time, remote and gig work. Curated for Chhattisgarh's growing economy.",
      },
      { property: "og:title", content: "Jobs in Raipur" },
      { property: "og:description", content: "Fresh openings across Raipur and Chhattisgarh." },
    ],
  }),
  component: () => (
    <VerticalIndex config={VERTICALS.jobs} detailRoute="/jobs/$slug" />
  ),
});