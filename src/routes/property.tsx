import { localPageHead } from "@/lib/seo/local-seo";
import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/property")({
  head: () => localPageHead("/property", "Property in Raipur | Flats, Shops & Plots", "Browse property listings in Raipur, Chhattisgarh, including flats, houses, plots and commercial spaces."),
  component: () => (
    <VerticalIndex config={VERTICALS.property} detailRoute="/property/$slug" />
  ),
});