import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, SlidersHorizontal, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ListingCard } from "@/components/shared/ListingCard";
import { CATEGORIES, DEALS } from "@/lib/deals";

export const Route = createFileRoute("/deals")({
  head: () => ({
    meta: [
      { property: "og:url", content: "https://raipurdeal.com/deals" },
      { name: "robots", content: "noindex, follow" },
      { title: "Browse Deals in Raipur — Raipur Deal" },
      {
        name: "description",
        content:
          "Every curated offer in Raipur — filter by neighborhood, category and price. Cafes, salons, spas, gyms and shopping.",
      },
      { property: "og:title", content: "Browse Deals in Raipur" },
      {
        property: "og:description",
        content: "Every curated deal in Raipur, filtered your way.",
      },
    ],
    links: [{ rel: "canonical", href: "https://raipurdeal.com/deals" }],
  }),
  component: Deals,
});

type Sort = "recommended" | "distance" | "rating" | "discount";

function Deals() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>(
    "All Deals",
  );
  const [sort, setSort] = useState<Sort>("recommended");

  const filtered = DEALS.filter(
    (d) => category === "All Deals" || d.category === category,
  );
  const sorted = [...filtered].sort((a, b) => {
    if (sort === "distance") return a.distanceKm - b.distanceKm;
    if (sort === "rating") return b.rating - a.rating;
    if (sort === "discount") return b.offerPct - a.offerPct;
    return 0;
  });

  return (
    <AppShell>
      <header className="sticky top-0 z-30 bg-background/90 px-5 pb-3 pt-6 backdrop-blur-md">
        <div className="mb-4 flex items-center gap-3">
          <Link
            to="/"
            aria-label="Back to home"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card"
          >
            <ArrowLeft className="size-4 text-foreground" aria-hidden />
          </Link>
          <h1 className="text-lg font-bold tracking-tight text-foreground">
            All Deals{" "}
            <span className="font-mono text-[10px] uppercase tracking-tighter text-muted-foreground">
              · Raipur
            </span>
          </h1>
        </div>
        <label className="relative mb-3 block">
          <span className="sr-only">Search deals</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            placeholder="Search deals…"
            className="w-full rounded-2xl border border-border bg-card py-3 pl-11 pr-4 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {CATEGORIES.map((c) => {
            const active = c === category;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={
                  active
                    ? "whitespace-nowrap rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background"
                    : "whitespace-nowrap rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground"
                }
              >
                {c}
              </button>
            );
          })}
        </div>
      </header>

      <main className="px-5 pt-4">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              {sorted.length}
            </span>{" "}
            deals
          </p>
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal
              className="size-3.5 text-muted-foreground"
              aria-hidden
            />
            <label htmlFor="sort" className="sr-only">
              Sort
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="bg-transparent text-xs font-semibold text-foreground focus:outline-none"
            >
              <option value="recommended">Recommended</option>
              <option value="distance">Nearest first</option>
              <option value="rating">Top rated</option>
              <option value="discount">Biggest discount</option>
            </select>
          </div>
        </div>

        <ul className="space-y-3">
          {sorted.map((d) => (
            <li key={d.slug}>
              <ListingCard deal={d} variant="list" />
            </li>
          ))}
          {sorted.length === 0 && (
            <li className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No deals in this category yet. Check back soon.
            </li>
          )}
        </ul>
      </main>
    </AppShell>
  );
}