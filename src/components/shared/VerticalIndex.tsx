import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  listListings,
  listCategoriesByVertical,
  listAllAreas,
} from "@/lib/listings.functions";
import type { VerticalConfig, ListingSort } from "@/lib/listings";
import { LISTING_SORTS } from "@/lib/listings";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { ListingItemCard } from "./ListingItemCard";
import { Filter, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function VerticalIndex({
  config,
  detailRoute,
}: {
  config: VerticalConfig;
  detailRoute: string;
}) {
  const [category, setCategory] = useState<string | undefined>();
  const [area, setArea] = useState<string | undefined>();
  const [sort, setSort] = useState<ListingSort>("featured");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const listFn = useServerFn(listListings);
  const catsFn = useServerFn(listCategoriesByVertical);
  const areasFn = useServerFn(listAllAreas);

  const items = useQuery({
    queryKey: ["listings", config.type, { category, area, sort, search }],
    queryFn: () =>
      listFn({
        data: { type: config.type, category, area, sort, search: search || undefined },
      }),
  });
  const cats = useQuery({
    queryKey: ["cats", config.vertical],
    queryFn: () => catsFn({ data: { vertical: config.vertical } }),
  });
  const areas = useQuery({ queryKey: ["areas"], queryFn: () => areasFn() });

  const chips = useMemo(() => [{ slug: undefined, name: "All" }, ...(cats.data ?? [])], [cats.data]);

  return (
    <SiteLayout>
      <section className="border-b border-border bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            Raipur · {config.title}
          </p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            {config.title} in Raipur
          </h1>
          <p className="mt-3 max-w-xl text-base text-muted-foreground">
            {config.tagline}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label className="relative flex-1 min-w-[240px]">
              <span className="sr-only">Search</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${config.emptyLabel}…`}
                className="w-full rounded-full border border-border bg-background px-5 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowFilters((f) => !f)}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-3 text-sm font-medium"
            >
              <Filter className="size-4" aria-hidden /> Filters
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
        {/* Category chips */}
        <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
          {chips.map((c) => (
            <button
              key={c.slug ?? "all"}
              onClick={() => setCategory(c.slug)}
              className={cn(
                "whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-colors",
                category === c.slug
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-foreground hover:border-foreground/20",
              )}
            >
              {c.name}
            </button>
          ))}
        </div>

        {showFilters && (
          <div className="mb-6 grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-3">
            <label className="text-xs">
              <span className="mb-1 block font-medium text-muted-foreground">Area</span>
              <select
                value={area ?? ""}
                onChange={(e) => setArea(e.target.value || undefined)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              >
                <option value="">All areas</option>
                {(areas.data ?? []).map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs">
              <span className="mb-1 block font-medium text-muted-foreground">Sort by</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as ListingSort)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              >
                {LISTING_SORTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {/* Results */}
        {items.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : items.isError ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Something went wrong loading {config.emptyLabel}. Please try again.
          </div>
        ) : (items.data ?? []).length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
            <p className="text-sm font-semibold text-foreground">
              No {config.emptyLabel} match your filters
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try clearing filters or search a different term.
            </p>
          </div>
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground">
              {items.data!.length} {config.emptyLabel}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.data!.map((it) => (
                <ListingItemCard key={it.id} item={it} detailRoute={detailRoute} />
              ))}
            </div>
          </>
        )}

        <div className="mt-16 flex items-center justify-between border-t border-border pt-6 text-xs text-muted-foreground">
          <span>Prices and availability may vary. Contact the seller to confirm.</span>
          <Link
            to="/vendor"
            className="inline-flex items-center gap-1 font-semibold text-foreground"
          >
            List your business <ChevronDown className="size-3 -rotate-90" aria-hidden />
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}