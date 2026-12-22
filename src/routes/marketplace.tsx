import { createFileRoute, Link } from "@tanstack/react-router";
import { CommerceMarketplace } from "@/components/commerce/CommerceMarketplace";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/marketplace")({
  validateSearch: (search: Record<string, unknown>): { tab?: "shop" | "cart" | "orders" | "listings" } => ({
    tab: search.tab === "cart" || search.tab === "orders" || search.tab === "listings" ? search.tab : "shop",
  }),
  head: () => ({
    meta: [
      { property: "og:url", content: "/marketplace" },
      { title: "Shop Raipur — Local shopping & delivery | Raipur Deal" },
      { name: "description", content: "Shop genuine inventory from local Raipur retailers, select your delivery area and order with cash on delivery." },
    ],
  }),
  component: Marketplace,
});
function Marketplace() {
  const { tab } = Route.useSearch();
  if (tab === "listings") return <><div className="p-4"><Link to="/marketplace" search={{tab:"shop"}} className="font-semibold underline">Back to online shopping</Link></div><VerticalIndex config={VERTICALS.marketplace} detailRoute="/marketplace/$slug" /></>;
  return <CommerceMarketplace initialTab={tab ?? "shop"} />;
}
