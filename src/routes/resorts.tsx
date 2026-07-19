import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  MapPin,
  Star,
  Phone,
  MessageCircle,
  Navigation,
  Heart,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  Map as MapIcon,
  X,
} from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { cn } from "@/lib/utils";
import {
  RESORTS,
  TAG_LABEL,
  AMENITY_LABEL,
  BADGE_LABEL,
  SPECIAL_SECTIONS,
  type Resort,
  type ResortTag,
  type ResortAmenity,
} from "@/lib/resorts";

const QUICK_TAGS: ResortTag[] = [
  "family",
  "couples",
  "luxury",
  "budget",
  "day_out",
  "swimming_pool",
  "water_park",
  "pet_friendly",
  "kids_friendly",
  "adventure",
  "wedding_venue",
  "corporate_retreat",
  "weekend_getaway",
];

const AMENITY_KEYS = Object.keys(AMENITY_LABEL) as ResortAmenity[];

const DISTANCE_BUCKETS: { label: string; max: number }[] = [
  { label: "≤ 10 km", max: 10 },
  { label: "≤ 25 km", max: 25 },
  { label: "≤ 50 km", max: 50 },
  { label: "Any", max: Infinity },
];

const PRICE_BUCKETS: { label: string; max: number }[] = [
  { label: "≤ ₹2,000", max: 2000 },
  { label: "≤ ₹4,000", max: 4000 },
  { label: "≤ ₹7,000", max: 7000 },
  { label: "Any", max: Infinity },
];

const RATING_BUCKETS = [4.5, 4.0, 3.5, 0];

export const Route = createFileRoute("/resorts")({
  head: () => {
    const title = "Best Resorts Near Raipur — Family, Couples, Luxury & Day Out | Raipur Deal";
    const desc =
      "Discover the best resorts near Raipur for families, couples, weekend getaways, day outings, corporate events and staycations. Prices, amenities and directions.";
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Best Resorts Near Raipur",
      itemListElement: RESORTS.slice(0, 20).map((r, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Resort",
          name: r.name,
          address: r.location,
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: r.rating,
            reviewCount: 25,
          },
          priceRange: `₹${r.priceFrom}+`,
          url: `/resorts/${r.slug}`,
        },
      })),
    };
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { property: "og:url", content: "/resorts" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: "/resorts" }],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(jsonLd) },
      ],
    };
  },
  component: ResortsPage,
});

function ResortsPage() {
  const [search, setSearch] = useState("");
  const [activeTags, setActiveTags] = useState<Set<ResortTag>>(new Set());
  const [amenities, setAmenities] = useState<Set<ResortAmenity>>(new Set());
  const [distance, setDistance] = useState<number>(Infinity);
  const [price, setPrice] = useState<number>(Infinity);
  const [rating, setRating] = useState<number>(0);
  const [openNow, setOpenNow] = useState(false);
  const [view, setView] = useState<"grid" | "map">("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [saved, setSaved] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return RESORTS.filter((r) => {
      if (q && !r.name.toLowerCase().includes(q) && !r.location.toLowerCase().includes(q) && !r.tagline.toLowerCase().includes(q))
        return false;
      if (r.distanceKm > distance) return false;
      if (r.priceFrom > price) return false;
      if (r.rating < rating) return false;
      if (openNow && !r.isOpenNow) return false;
      for (const t of activeTags) if (!r.tags.includes(t)) return false;
      for (const a of amenities) if (!r.amenities.includes(a)) return false;
      return true;
    });
  }, [search, activeTags, amenities, distance, price, rating, openNow]);

  const toggleTag = (t: ResortTag) => {
    setActiveTags((s) => {
      const next = new Set(s);
      next.has(t) ? next.delete(t) : next.add(t);
      return next;
    });
  };
  const toggleAmenity = (a: ResortAmenity) => {
    setAmenities((s) => {
      const next = new Set(s);
      next.has(a) ? next.delete(a) : next.add(a);
      return next;
    });
  };
  const toggleSave = (slug: string) =>
    setSaved((s) => {
      const next = new Set(s);
      next.has(slug) ? next.delete(slug) : next.add(slug);
      return next;
    });

  const hasFilters =
    activeTags.size > 0 ||
    amenities.size > 0 ||
    distance !== Infinity ||
    price !== Infinity ||
    rating > 0 ||
    openNow ||
    search.length > 0;

  return (
    <SiteLayout>
      {/* Hero */}
      <section className="border-b border-border bg-gradient-to-br from-accent/5 via-card/50 to-background">
        <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            Raipur · Resorts
          </p>
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
            🏝️ Best Resorts Near Raipur
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
            Discover the best resorts for family trips, couples, weekend getaways, day outings,
            corporate events and staycations around Raipur.
          </p>

          {/* Search bar */}
          <div className="mt-6 flex items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-sm">
            <Search className="ml-2 size-5 text-muted-foreground" aria-hidden />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resorts..."
              className="flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-muted-foreground"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="rounded-full p-1 text-muted-foreground hover:bg-muted"
                aria-label="Clear"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Quick chips */}
          <div className="mt-4 -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
            <div className="flex gap-2">
              {QUICK_TAGS.map((t) => {
                const active = activeTags.has(t);
                return (
                  <button
                    key={t}
                    onClick={() => toggleTag(t)}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border bg-card text-foreground hover:bg-muted",
                    )}
                  >
                    {TAG_LABEL[t]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="sticky top-14 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 md:px-6">
          <div className="text-xs text-muted-foreground md:text-sm">
            <span className="font-semibold text-foreground">{filtered.length}</span> resorts
            {hasFilters && (
              <button
                onClick={() => {
                  setActiveTags(new Set());
                  setAmenities(new Set());
                  setDistance(Infinity);
                  setPrice(Infinity);
                  setRating(0);
                  setOpenNow(false);
                  setSearch("");
                }}
                className="ml-3 text-accent underline-offset-2 hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFiltersOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted"
            >
              <SlidersHorizontal className="size-3.5" /> Filters
            </button>
            <div className="inline-flex overflow-hidden rounded-full border border-border">
              <button
                onClick={() => setView("grid")}
                className={cn(
                  "inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium",
                  view === "grid" ? "bg-accent text-accent-foreground" : "bg-card hover:bg-muted",
                )}
                aria-pressed={view === "grid"}
              >
                <LayoutGrid className="size-3.5" /> Grid
              </button>
              <button
                onClick={() => setView("map")}
                className={cn(
                  "inline-flex items-center gap-1 border-l border-border px-3 py-1.5 text-xs font-medium",
                  view === "map" ? "bg-accent text-accent-foreground" : "bg-card hover:bg-muted",
                )}
                aria-pressed={view === "map"}
              >
                <MapIcon className="size-3.5" /> Map
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        {view === "map" ? (
          <MapView resorts={filtered} />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
            No resorts match your filters. Try clearing a few.
          </div>
        ) : hasFilters ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((r) => (
              <ResortCard key={r.slug} resort={r} saved={saved.has(r.slug)} onSave={() => toggleSave(r.slug)} />
            ))}
          </div>
        ) : (
          <div className="space-y-12">
            {SPECIAL_SECTIONS.map((s) => {
              const items = RESORTS.filter(s.filter).slice(0, 6);
              if (items.length === 0) return null;
              return (
                <section key={s.key}>
                  <h2 className="mb-4 text-lg font-bold tracking-tight md:text-xl">{s.title}</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((r) => (
                      <ResortCard
                        key={`${s.key}-${r.slug}`}
                        resort={r}
                        saved={saved.has(r.slug)}
                        onSave={() => toggleSave(r.slug)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Related content */}
        <section className="mt-14 rounded-2xl border border-border bg-card p-6">
          <h2 className="mb-4 text-base font-bold md:text-lg">Explore more around Raipur</h2>
          <div className="flex flex-wrap gap-2">
            {[
              { to: "/trip-planner", label: "Weekend Trips" },
              { to: "/places", label: "Nearby Waterfalls" },
              { to: "/places", label: "Nearby Temples" },
              { to: "/places", label: "Nearby Tourist Places" },
              { to: "/restaurants", label: "Nearby Restaurants" },
              { to: "/restaurants", label: "Nearby Cafes" },
              { to: "/places", label: "Adventure Parks" },
            ].map((l) => (
              <Link
                key={l.label}
                to={l.to}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Filters drawer */}
      {filtersOpen && (
        <FiltersDrawer
          onClose={() => setFiltersOpen(false)}
          amenities={amenities}
          toggleAmenity={toggleAmenity}
          distance={distance}
          setDistance={setDistance}
          price={price}
          setPrice={setPrice}
          rating={rating}
          setRating={setRating}
          openNow={openNow}
          setOpenNow={setOpenNow}
        />
      )}

      {/* Mobile sticky filter button */}
      <button
        onClick={() => setFiltersOpen(true)}
        className="fixed bottom-20 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground shadow-lg md:hidden"
      >
        <SlidersHorizontal className="size-4" /> Filters
        {(activeTags.size + amenities.size + (openNow ? 1 : 0)) > 0 && (
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-accent-foreground/20 text-[10px]">
            {activeTags.size + amenities.size + (openNow ? 1 : 0)}
          </span>
        )}
      </button>
    </SiteLayout>
  );
}

function ResortCard({
  resort: r,
  saved,
  onSave,
}: {
  resort: Resort;
  saved: boolean;
  onSave: () => void;
}) {
  const wa = `https://wa.me/${r.whatsapp}`;
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-md">
      <Link
        to="/resorts/$slug"
        params={{ slug: r.slug }}
        className="relative block aspect-[4/3] overflow-hidden bg-muted"
      >
        <img
          src={r.coverImage}
          alt={r.name}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {r.badges[0] && (
          <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-semibold shadow-sm backdrop-blur">
            {BADGE_LABEL[r.badges[0]].emoji} {BADGE_LABEL[r.badges[0]].label}
          </span>
        )}
        <button
          onClick={(e) => {
            e.preventDefault();
            onSave();
          }}
          aria-label={saved ? "Unsave" : "Save"}
          className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-background/90 shadow-sm backdrop-blur hover:bg-background"
        >
          <Heart className={cn("size-4", saved ? "fill-accent stroke-accent" : "text-foreground")} />
        </button>
        <span
          className={cn(
            "absolute bottom-3 left-3 rounded-full px-2 py-0.5 text-[10px] font-semibold",
            r.isOpenNow ? "bg-emerald-500/90 text-white" : "bg-muted text-muted-foreground",
          )}
        >
          {r.isOpenNow ? "Open now" : "Closed"}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            to="/resorts/$slug"
            params={{ slug: r.slug }}
            className="text-sm font-bold leading-snug hover:text-accent"
          >
            {r.name}
          </Link>
          <span className="flex items-center gap-0.5 text-xs font-semibold">
            <Star className="size-3 fill-accent stroke-accent" aria-hidden /> {r.rating.toFixed(1)}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{r.tagline}</p>
        <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
          <MapPin className="size-3" /> {r.location} · {r.distanceKm} km
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {r.amenities.slice(0, 4).map((a) => (
            <span
              key={a}
              className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground"
            >
              {AMENITY_LABEL[a]}
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-sm font-bold">
            ₹{r.priceFrom.toLocaleString("en-IN")}
            <span className="ml-1 text-[10px] font-normal text-muted-foreground">
              {r.priceLabel}
            </span>
          </span>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-1.5">
          <Link
            to="/resorts/$slug"
            params={{ slug: r.slug }}
            className="col-span-4 rounded-full bg-foreground py-2 text-center text-xs font-semibold text-background hover:opacity-90"
          >
            View Details
          </Link>
          <a
            href={`tel:${r.phone}`}
            aria-label="Call"
            className="grid place-items-center rounded-full border border-border py-2 hover:bg-muted"
          >
            <Phone className="size-3.5" />
          </a>
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            aria-label="WhatsApp"
            className="grid place-items-center rounded-full border border-border py-2 hover:bg-muted"
          >
            <MessageCircle className="size-3.5" />
          </a>
          <a
            href={r.mapsUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Directions"
            className="grid place-items-center rounded-full border border-border py-2 hover:bg-muted"
          >
            <Navigation className="size-3.5" />
          </a>
          <button
            onClick={onSave}
            aria-label={saved ? "Saved" : "Save"}
            className="grid place-items-center rounded-full border border-border py-2 hover:bg-muted"
          >
            <Heart className={cn("size-3.5", saved && "fill-accent stroke-accent")} />
          </button>
        </div>
      </div>
    </div>
  );
}

function MapView({ resorts }: { resorts: Resort[] }) {
  const query = resorts.length > 0
    ? `resorts near Raipur`
    : "resorts near Raipur";
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-border">
        <iframe
          title="Resorts near Raipur"
          className="h-[400px] w-full md:h-[520px]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {resorts.map((r) => (
          <a
            key={r.slug}
            href={r.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:bg-muted"
          >
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
              <MapPin className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{r.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {r.location} · {r.distanceKm} km
              </p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

function FiltersDrawer(props: {
  onClose: () => void;
  amenities: Set<ResortAmenity>;
  toggleAmenity: (a: ResortAmenity) => void;
  distance: number;
  setDistance: (n: number) => void;
  price: number;
  setPrice: (n: number) => void;
  rating: number;
  setRating: (n: number) => void;
  openNow: boolean;
  setOpenNow: (b: boolean) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/40 md:items-stretch">
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-background p-5 shadow-xl md:max-h-none md:max-w-md md:rounded-none md:rounded-l-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">Filters</h3>
          <button
            onClick={props.onClose}
            className="rounded-full p-1 hover:bg-muted"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <FilterGroup label="Distance from Raipur">
          <ChipRow
            options={DISTANCE_BUCKETS.map((b) => ({ value: b.max, label: b.label }))}
            active={props.distance}
            onChange={props.setDistance}
          />
        </FilterGroup>

        <FilterGroup label="Price">
          <ChipRow
            options={PRICE_BUCKETS.map((b) => ({ value: b.max, label: b.label }))}
            active={props.price}
            onChange={props.setPrice}
          />
        </FilterGroup>

        <FilterGroup label="Rating">
          <ChipRow
            options={RATING_BUCKETS.map((r) => ({
              value: r,
              label: r === 0 ? "Any" : `${r}+`,
            }))}
            active={props.rating}
            onChange={props.setRating}
          />
        </FilterGroup>

        <FilterGroup label="Availability">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={props.openNow}
              onChange={(e) => props.setOpenNow(e.target.checked)}
              className="size-4 rounded border-border"
            />
            Open now
          </label>
        </FilterGroup>

        <FilterGroup label="Amenities">
          <div className="flex flex-wrap gap-2">
            {AMENITY_KEYS.map((a) => {
              const active = props.amenities.has(a);
              return (
                <button
                  key={a}
                  onClick={() => props.toggleAmenity(a)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium",
                    active
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-card hover:bg-muted",
                  )}
                >
                  {AMENITY_LABEL[a]}
                </button>
              );
            })}
          </div>
        </FilterGroup>

        <button
          onClick={props.onClose}
          className="mt-6 w-full rounded-full bg-accent py-3 text-sm font-semibold text-accent-foreground"
        >
          Show results
        </button>
      </div>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  );
}

function ChipRow<T extends number>({
  options,
  active,
  onChange,
}: {
  options: { value: T; label: string }[];
  active: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.label}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium",
            active === o.value
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border bg-card hover:bg-muted",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}