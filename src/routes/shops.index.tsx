import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { ArrowLeft, Plus, Search } from "lucide-react";
import { z } from "zod";
import { AppShell } from "@/components/layout/AppShell";
import { MerchantCard } from "@/components/shared/MerchantCard";
import { listShopFacets, listShops } from "@/lib/shops.functions";

const shopsSearch = z.object({
  category: z.string().optional(),
  area: z.string().optional(),
  q: z.string().optional(),
});

const shopsListQO = (input: {
  category?: string;
  area?: string;
  search?: string;
}) =>
  queryOptions({
    queryKey: ["shops", "list", input],
    queryFn: () => listShops({ data: input }),
  });

const facetsQO = queryOptions({
  queryKey: ["shops", "facets"],
  queryFn: () => listShopFacets(),
});

export const Route = createFileRoute("/shops/")({
  validateSearch: shopsSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(
        shopsListQO({
          category: deps.category,
          area: deps.area,
          search: deps.q,
        }),
      ),
      context.queryClient.ensureQueryData(facetsQO),
    ]);
    return null;
  },
  head: () => ({
    meta: [
      { property: "og:url", content: "/shops" },
      { title: "Shops & Businesses in Raipur — Raipur Deal" },
      {
        name: "description",
        content:
          "Discover the best cafés, salons, spas, gyms, sweets shops and local services across Raipur — Civil Lines, Shankar Nagar, Telibandha and more.",
      },
      {
        property: "og:title",
        content: "Shops & Businesses in Raipur",
      },
      {
        property: "og:description",
        content:
          "A curated directory of trusted local businesses across Raipur.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopsPage,
});

function ShopsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/shops/" });
  const { data: facets } = useSuspenseQuery(facetsQO);
  const { data: shops } = useSuspenseQuery(
    shopsListQO({
      category: search.category,
      area: search.area,
      search: search.q,
    }),
  );

  const setSearch = (patch: Partial<typeof search>) =>
    navigate({
      search: (prev: typeof search) => {
        const next: typeof search = { ...prev, ...patch };
        (Object.keys(next) as (keyof typeof next)[]).forEach((k) => {
          if (!next[k]) delete next[k];
        });
        return next;
      },
      replace: true,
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
            Shops{" "}
            <span className="font-mono text-[10px] uppercase tracking-tighter text-muted-foreground">
              · Raipur
            </span>
          </h1>
          <Link
            to="/shops/new"
            className="ml-auto inline-flex items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-[11px] font-semibold text-background"
          >
            <Plus className="size-3.5" aria-hidden />
            List yours
          </Link>
        </div>

        <label className="relative mb-3 block">
          <span className="sr-only">Search shops</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            defaultValue={search.q ?? ""}
            onChange={(e) => setSearch({ q: e.target.value || undefined })}
            placeholder="Search cafés, salons, gyms…"
            className="w-full rounded-2xl border border-border bg-card py-3 pl-11 pr-4 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </label>

        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          <FilterChip
            active={!search.category}
            onClick={() => setSearch({ category: undefined })}
            label="All"
          />
          {facets.categories.map((c) => (
            <FilterChip
              key={c.slug}
              active={search.category === c.slug}
              onClick={() => setSearch({ category: c.slug })}
              label={c.name}
            />
          ))}
        </div>
      </header>

      <main className="px-5 pb-24 pt-4">
        <div className="mb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Area
          </span>
          <FilterChip
            size="sm"
            active={!search.area}
            onClick={() => setSearch({ area: undefined })}
            label="Any"
          />
          {facets.areas.map((a) => (
            <FilterChip
              key={a.slug}
              size="sm"
              active={search.area === a.slug}
              onClick={() => setSearch({ area: a.slug })}
              label={a.name}
            />
          ))}
        </div>

        <p className="mb-4 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{shops.length}</span>{" "}
          {shops.length === 1 ? "business" : "businesses"}
        </p>

        {shops.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <p className="text-sm font-semibold text-foreground">
              No businesses match your filters yet.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try clearing filters, or list your own business to get started.
            </p>
            <Link
              to="/shops/new"
              className="mt-4 inline-flex items-center gap-1 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background"
            >
              <Plus className="size-3.5" aria-hidden />
              List your business
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {shops.map((m) => (
              <li key={m.id}>
                <MerchantCard merchant={m} variant="list" />
              </li>
            ))}
          </ul>
        )}
      </main>
    </AppShell>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  size = "md",
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  size?: "md" | "sm";
}) {
  const base =
    size === "sm"
      ? "whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium"
      : "whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium";
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? `${base} bg-foreground text-background`
          : `${base} border border-border bg-card text-foreground`
      }
    >
      {label}
    </button>
  );
}