import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listMerchantsByVertical } from "@/lib/listings.functions";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { BadgeCheck, MapPin, Star } from "lucide-react";

export const Route = createFileRoute("/restaurants")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/restaurants" },
      { title: "Best Restaurants & Cafés in Raipur | Raipur Deal" },
      {
        name: "description",
        content:
          "Discover Raipur's most-loved restaurants, cafés, bakeries and street food joints. Verified listings with menus, ratings and directions.",
      },
      { property: "og:title", content: "Raipur Restaurants" },
      { property: "og:description", content: "The city's most-loved places to eat." },
    ],
  }),
  component: RestaurantsPage,
});

function RestaurantsPage() {
  const fn = useServerFn(listMerchantsByVertical);
  const q = useQuery({
    queryKey: ["merchants", "restaurants"],
    queryFn: () => fn({ data: { vertical: "restaurants" } }),
  });
  return (
    <SiteLayout>
      <section className="border-b border-border bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            Raipur · Restaurants
          </p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Eat well in Raipur
          </h1>
          <p className="mt-3 max-w-xl text-base text-muted-foreground">
            The most-loved cafés, bakeries and dining rooms — curated by locals.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        {q.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : (q.data ?? []).length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
            No restaurants listed yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {q.data!.map((m) => (
              <Link
                key={m.id}
                to="/shops/$slug"
                params={{ slug: m.slug }}
                className="group overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-md"
              >
                <div className="aspect-[4/3] bg-muted">
                  {m.cover_image_url ? (
                    <img
                      src={m.cover_image_url}
                      alt={m.name}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-gradient-to-br from-muted to-accent/5">
                      <span className="font-serif text-3xl italic text-muted-foreground/50">
                        {m.name.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="flex items-center gap-1 text-sm font-bold">
                    {m.name}
                    {m.is_verified && (
                      <BadgeCheck className="size-4 text-accent" aria-label="Verified" />
                    )}
                  </h3>
                  {m.tagline && (
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {m.tagline}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3" aria-hidden />
                      {m.area?.name ?? m.city}
                    </span>
                    {Number(m.rating_avg) > 0 && (
                      <span className="flex items-center gap-0.5 font-semibold text-foreground">
                        <Star className="size-3 fill-accent stroke-accent" aria-hidden />
                        {Number(m.rating_avg).toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}