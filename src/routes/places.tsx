import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useSuspenseQuery, useQuery, queryOptions } from "@tanstack/react-query";
import { MapPin, Star, Clock, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { listPlaces, listPlacesFacets, type PlaceCard } from "@/lib/places.functions";

const placesQO = queryOptions({
  queryKey: ["places", "all"],
  queryFn: () => listPlaces({ data: {} }),
  staleTime: 5 * 60_000,
});
const facetsQO = queryOptions({
  queryKey: ["places", "facets"],
  queryFn: () => listPlacesFacets(),
  staleTime: 30 * 60_000,
});

export const Route = createFileRoute("/places")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(placesQO),
      context.queryClient.ensureQueryData(facetsQO),
    ]),
  head: () => ({
    meta: [
      { title: "Places to Visit in & Around Raipur — Raipur Deal" },
      {
        name: "description",
        content:
          "Discover the best places to visit in and around Raipur: waterfalls, temples, wildlife, dams, historical sites, weekend trips and hidden gems with travel guides, itineraries and nearby stays.",
      },
      { property: "og:title", content: "Places to Visit in & Around Raipur" },
      { property: "og:description", content: "The complete Raipur travel guide — curated destinations, itineraries and nearby local businesses." },
    ],
  }),
  errorComponent: () => (
    <AppShell>
      <div className="p-6 text-sm text-muted-foreground">Could not load places. Please retry.</div>
    </AppShell>
  ),
  notFoundComponent: () => <AppShell><div className="p-6">Not found</div></AppShell>,
  component: PlacesIndex,
});

const TRIP_PRESETS = [
  { key: "weekend", label: "Weekend Trips" },
  { key: "family", label: "Family Trips" },
  { key: "romantic", label: "Romantic" },
  { key: "adventure", label: "Adventure" },
  { key: "nature", label: "Nature" },
  { key: "temples", label: "Temples" },
  { key: "historical", label: "Historical" },
  { key: "hidden-gems", label: "Hidden Gems" },
];

function PlacesIndex() {
  const { data: places } = useSuspenseQuery(placesQO);
  const { data: facets } = useSuspenseQuery(facetsQO);
  const [cat, setCat] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!cat) return places;
    return places.filter((p) => p.category.toLowerCase() === cat.toLowerCase());
  }, [places, cat]);

  const hero = places[0];

  return (
    <AppShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        {hero?.cover_image || hero?.images?.[0] ? (
          <img
            src={hero.cover_image || hero.images[0]}
            alt={hero.name}
            loading="eager"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600" />
        )}
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative px-5 pb-10 pt-14 text-white">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> Your Raipur travel guide
          </div>
          <h1 className="mt-3 text-3xl font-semibold leading-tight">
            Places to Visit in & Around Raipur
          </h1>
          <p className="mt-2 max-w-md text-sm text-white/85">
            Handpicked waterfalls, wildlife, temples, historical sites and weekend escapes — with maps, tips and nearby stays.
          </p>
        </div>
      </section>

      {/* Trip presets */}
      <section className="border-b bg-background">
        <div className="scrollbar-hide flex gap-2 overflow-x-auto px-5 py-3">
          {TRIP_PRESETS.map((t) => (
            <Link
              key={t.key}
              to="/places"
              search={{ trip: t.key }}
              className="whitespace-nowrap rounded-full border bg-card px-3.5 py-1.5 text-xs font-medium hover:bg-accent"
            >
              {t.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Category chips */}
      <section className="px-5 pt-4">
        <div className="scrollbar-hide -mx-1 flex gap-2 overflow-x-auto pb-1">
          <Chip active={cat === null} onClick={() => setCat(null)} label={`All · ${places.length}`} />
          {facets.categories.map((c) => (
            <Chip
              key={c.name}
              active={cat === c.name}
              onClick={() => setCat(c.name)}
              label={`${c.name} · ${c.count}`}
            />
          ))}
        </div>
      </section>

      {/* Grid */}
      <section className="grid grid-cols-1 gap-4 px-5 pb-8 pt-4 sm:grid-cols-2">
        {filtered.map((p) => (
          <PlaceGridCard key={p.id} p={p} />
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            No places match this filter yet.
          </div>
        )}
      </section>
    </AppShell>
  );
}

function Chip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent"
      }`}
    >
      {label}
    </button>
  );
}

function PlaceGridCard({ p }: { p: PlaceCard }) {
  const img = p.cover_image || p.images?.[0] || p.gallery?.[0];
  return (
    <Link
      to="/places/$slug"
      params={{ slug: p.slug }}
      className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        {img ? (
          <img
            src={img}
            alt={p.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-indigo-500/20 to-fuchsia-500/20" />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
          {p.category}
        </span>
        {p.rating_avg > 0 && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-foreground shadow">
            <Star className="h-3 w-3 fill-amber-400 text-amber-500" /> {Number(p.rating_avg).toFixed(1)}
          </span>
        )}
      </div>
      <div className="p-3.5">
        <h3 className="line-clamp-1 text-sm font-semibold">{p.name}</h3>
        {p.description && (
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.description}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          {p.distance_km != null && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {p.distance_km} km
            </span>
          )}
          {p.travel_time && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" /> {p.travel_time}
            </span>
          )}
          {p.entry_fee && <span>· {p.entry_fee}</span>}
        </div>
      </div>
    </Link>
  );
}
