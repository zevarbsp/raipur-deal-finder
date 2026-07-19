import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/buy-sell")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/buy-sell" },
      { title: "Buy & Sell Second-Hand in Raipur | Raipur Deal" },
      {
        name: "description",
        content:
          "Buy and sell pre-loved phones, furniture, bikes, appliances and more across Raipur. Meet locally, deal safely.",
      },
      { property: "og:title", content: "Raipur Buy & Sell" },
      { property: "og:description", content: "Second-hand deals across Raipur." },
    ],
  }),
  component: () => (
    <VerticalIndex config={VERTICALS["buy-sell"]} detailRoute="/buy-sell/$slug" />
  ),
});