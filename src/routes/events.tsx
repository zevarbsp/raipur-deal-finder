import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/events")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/events" },
      { title: "Events in Raipur — Concerts, Workshops & More | Raipur Deal" },
      {
        name: "description",
        content:
          "What's on in Raipur — live music, comedy, food festivals, workshops and community meet-ups. Book your spot.",
      },
      { property: "og:title", content: "Events in Raipur" },
      { property: "og:description", content: "Concerts, meetups, workshops and festivals across Raipur." },
    ],
  }),
  component: () => (
    <VerticalIndex config={VERTICALS.events} detailRoute="/events/$slug" />
  ),
});