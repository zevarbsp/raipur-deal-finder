import { localPageHead } from "@/lib/seo/local-seo";
import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/events")({
  head: () => localPageHead("/events", "Events in Raipur | Workshops, Festivals & Meetups", "Explore event listings in Raipur, Chhattisgarh. Check dates, venue and organiser details."),
  component: () => (
    <VerticalIndex config={VERTICALS.events} detailRoute="/events/$slug" />
  ),
});