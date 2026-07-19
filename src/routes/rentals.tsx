import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/rentals")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/rentals" },
      { title: "Rent Vehicles, Equipment & Gear in Raipur | Raipur Deal" },
      {
        name: "description",
        content:
          "Rent cars, bikes, cameras, party gear, furniture and tools in Raipur — by the hour, day or month.",
      },
      { property: "og:title", content: "Raipur Rentals" },
      { property: "og:description", content: "Rent vehicles, gear and more across Raipur." },
    ],
  }),
  component: () => (
    <VerticalIndex config={VERTICALS.rentals} detailRoute="/rentals/$slug" />
  ),
});