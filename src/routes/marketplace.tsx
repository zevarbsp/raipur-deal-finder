import { createFileRoute, Link } from "@tanstack/react-router";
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
    <>
      <div className="mx-auto max-w-6xl px-4 pt-4"><Link to="/shopping" className="inline-flex rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">Shop available products →</Link></div>
      <VerticalIndex config={VERTICALS.marketplace} detailRoute="/marketplace/$slug" />
    </>
  ),
});