import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/marketplace")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/marketplace" },
      { title: "Marketplace — Shop Raipur's Best Products | Raipur Deal" },
      {
        name: "description",
        content:
          "Discover authentic products from Raipur's most-loved shops — electronics, fashion, home, groceries and more. Verified sellers, honest prices.",
      },
      { property: "og:title", content: "Raipur Marketplace — Shop Local" },
      { property: "og:description", content: "Authentic products from verified Raipur sellers." },
    ],
  }),
  component: () => (
    <VerticalIndex config={VERTICALS.marketplace} detailRoute="/marketplace/$slug" />
  ),
});