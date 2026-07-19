import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/property")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/property" },
      { title: "Property in Raipur — Buy, Rent, Lease | Raipur Deal" },
      {
        name: "description",
        content:
          "Browse verified homes, shops, offices and plots across Raipur — for sale and for rent. Direct owner and trusted broker listings.",
      },
      { property: "og:title", content: "Raipur Property Listings" },
      { property: "og:description", content: "Homes, shops and plots for sale or rent across Raipur." },
    ],
  }),
  component: () => (
    <VerticalIndex config={VERTICALS.property} detailRoute="/property/$slug" />
  ),
});