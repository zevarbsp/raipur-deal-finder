import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { z } from "zod";
import { universalSearch } from "@/lib/listings.functions";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { ListingItemCard } from "@/components/shared/ListingItemCard";
import { Search as SearchIcon, BadgeCheck } from "lucide-react";
import { VERTICALS } from "@/lib/listings";

const searchSchema = z.object({ q: z.string().optional() });

export const Route = createFileRoute("/search")({
  validateSearch: (input) => searchSchema.parse(input),
  head: () => ({
    meta: [
      { property: "og:url", content: "/search" },
      { title: "Search Raipur Deal — Everything Local" },
      {
        name: "description",
        content:
          "Search shops, products, services, jobs, events and more across Raipur — all in one place.",
      },
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  component: SearchPage,
});

function detailRouteFor(type: string): string {
  const map: Record<string, string> = {
    product: "/marketplace/$slug",
    service: "/services/$slug",
    property: "/property/$slug",
    rental: "/rentals/$slug",
    classified: "/buy-sell/$slug",
    job: "/jobs/$slug",
    event: "/events/$slug",
  };
  return map[type] ?? "/marketplace/$slug";
}

function SearchPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState(search.q ?? "");
  const fn = useServerFn(universalSearch);
  const query = useQuery({
    queryKey: ["search", search.q],
    queryFn: () => fn({ data: { q: search.q! } }),
    enabled: !!search.q && search.q.length > 0,
  });

  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        <h1 className="sr-only">Search Raipur Deal</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ search: { q: q.trim() || undefined } });
          }}
          className="relative"
        >
          <SearchIcon
            className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search shops, products, services, jobs…"
            className="w-full rounded-full border border-border bg-card py-4 pl-14 pr-6 text-base focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </form>

        {!search.q ? (
          <p className="mt-8 text-sm text-muted-foreground">
            Start typing to find anything in Raipur.
          </p>
        ) : query.isLoading ? (
          <p className="mt-8 text-sm text-muted-foreground">Searching…</p>
        ) : query.data ? (
          <>
            <section className="mt-10">
              <h2 className="mb-4 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Businesses ({query.data.merchants.length})
              </h2>
              {query.data.merchants.length === 0 ? (
                <p className="text-sm text-muted-foreground">No businesses match.</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {query.data.merchants.map((m) => (
                    <li key={m.id}>
                      <Link
                        to="/shops/$slug"
                        params={{ slug: m.slug }}
                        className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 hover:shadow-sm"
                      >
                        <div className="grid size-12 place-items-center rounded-full bg-accent/10 font-bold text-accent">
                          {m.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1 truncate font-semibold">
                            {m.name}
                            {m.is_verified && (
                              <BadgeCheck className="size-4 text-accent" aria-label="Verified" />
                            )}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {m.category?.name ?? m.vertical} · {m.area?.name ?? ""}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="mt-10">
              <h2 className="mb-4 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Listings ({query.data.listings.length})
              </h2>
              {query.data.listings.length === 0 ? (
                <p className="text-sm text-muted-foreground">No listings match.</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {query.data.listings.map((l) => (
                    <ListingItemCard
                      key={l.id}
                      item={l}
                      detailRoute={detailRouteFor(l.type)}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}

        <p className="mt-16 text-center text-xs text-muted-foreground">
          Explore by category:{" "}
          {Object.values(VERTICALS).map((v, i) => (
            <span key={v.key}>
              {i > 0 && " · "}
              <Link
                to={v.route as never}
                className="font-medium text-foreground hover:underline"
              >
                {v.title}
              </Link>
            </span>
          ))}
        </p>
      </div>
    </SiteLayout>
  );
}