import { localPageHead } from "@/lib/seo/local-seo";
import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/services")({
  head: () => localPageHead("/services", "Home & Local Services in Raipur | Raipur Deal", "Find listed home repair, appliance service, cleaning, tutors and beauty services in Raipur. Check availability with providers."),
  component: () => (
    <VerticalIndex config={VERTICALS.services} detailRoute="/services/$slug" />
  ),
});