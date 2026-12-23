import { localPageHead } from "@/lib/seo/local-seo";
import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/buy-sell")({
  head: () => localPageHead("/buy-sell", "Buy & Sell Second-Hand in Raipur | Raipur Deal", "Browse local second-hand listings in Raipur, from phones and furniture to vehicles. Contact sellers to check condition."),
  component: () => (
    <VerticalIndex config={VERTICALS["buy-sell"]} detailRoute="/buy-sell/$slug" />
  ),
});