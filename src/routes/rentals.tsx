import { localPageHead } from "@/lib/seo/local-seo";
import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/rentals")({
  head: () => localPageHead("/rentals", "Rentals in Raipur | Vehicles, Equipment & Furniture", "Find vehicle, equipment and furniture rental listings in Raipur. Check terms with providers."),
  component: () => (
    <VerticalIndex config={VERTICALS.rentals} detailRoute="/rentals/$slug" />
  ),
});