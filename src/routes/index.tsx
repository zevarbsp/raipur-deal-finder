import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, ChevronRight, MapPin } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ListingCard } from "@/components/shared/ListingCard";
import { CATEGORIES, DEALS, NEIGHBORHOODS, formatINR } from "@/lib/deals";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const hero = DEALS.find((d) => d.editorsChoice) ?? DEALS[0];
  const trending = DEALS.filter((d) => d.slug !== hero.slug).slice(0, 5);

  return (
    <AppShell>
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/90 px-5 pb-4 pt-8 backdrop-blur-md">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Discovering
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Raipur{" "}
              <span className="font-serif italic font-semibold text-accent">
                City
              </span>
            </h1>
          </div>
          <button
            type="button"
            aria-label="Change location"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-accent/20 bg-accent/10 text-accent"
          >
            <span className="size-2 animate-pulse rounded-full bg-accent" />
          </button>
        </div>
        <label className="relative block">
          <span className="sr-only">Search</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            placeholder="Search cafes, spas, or gyms…"
            className="w-full rounded-2xl border border-border bg-card py-3.5 pl-11 pr-4 text-sm transition-shadow placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
      </header>

      <main className="space-y-9 px-5">
        {/* Category chips */}
        <nav aria-label="Categories" className="-mx-5 px-5">
          <ul className="no-scrollbar flex gap-2 overflow-x-auto">
            {CATEGORIES.map((c, i) => (
              <li key={c}>
                <button
                  type="button"
                  className={
                    i === 0
                      ? "whitespace-nowrap rounded-full bg-foreground px-5 py-2.5 text-xs font-semibold text-background"
                      : "whitespace-nowrap rounded-full border border-border bg-card px-5 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/20"
                  }
                >
                  {c}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Hero featured */}
        <section aria-labelledby="hero-title">
          <Link
            to="/deals/$slug"
            params={{ slug: hero.slug }}
            className="group relative block overflow-hidden rounded-[32px]"
          >
            <img
              src={hero.image}
              alt={hero.merchant}
              width={800}
              height={1000}
              className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-foreground/90 via-foreground/20 to-transparent p-6">
              <span className="mb-3 w-fit rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
                Editor's Choice
              </span>
              <h2
                id="hero-title"
                className="mb-1 text-3xl font-bold tracking-tight text-background"
              >
                {hero.merchant}
              </h2>
              <p className="mb-4 text-sm text-background/80">
                {hero.neighborhood} · {hero.rating} ★
              </p>
              <div className="flex items-center justify-between rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                <span className="font-semibold text-background">
                  {hero.headline}
                </span>
                <span className="font-mono text-xs uppercase tracking-tighter text-background/70">
                  View →
                </span>
              </div>
            </div>
          </Link>
        </section>

        {/* Trending Rail */}
        <section aria-labelledby="trending-title">
          <div className="mb-4 flex items-baseline justify-between">
            <h3
              id="trending-title"
              className="text-lg font-bold tracking-tight text-foreground"
            >
              Trending Nearby
            </h3>
            <Link
              to="/deals"
              className="text-xs font-bold uppercase tracking-wide text-accent"
            >
              See All
            </Link>
          </div>
          <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
            {trending.map((d) => (
              <ListingCard key={d.slug} deal={d} />
            ))}
          </div>
        </section>

        {/* Neighborhood picks */}
        <section aria-labelledby="neighborhoods-title">
          <div className="mb-4 flex items-baseline justify-between">
            <h3
              id="neighborhoods-title"
              className="text-lg font-bold tracking-tight text-foreground"
            >
              By Neighborhood
            </h3>
            <span className="font-mono text-[10px] uppercase tracking-tighter text-muted-foreground">
              Raipur
            </span>
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {NEIGHBORHOODS.map((n) => (
              <li key={n.name}>
                <Link
                  to="/deals"
                  className="flex h-24 flex-col justify-between rounded-2xl border border-border bg-card p-3.5 transition-colors hover:border-foreground/20"
                >
                  <MapPin className="size-4 text-accent" aria-hidden />
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {n.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {n.count} deals
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Value strip */}
        <section className="rounded-3xl bg-foreground p-6 text-background">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-background/60">
            Curated for Raipur
          </p>
          <p className="font-serif text-2xl italic leading-tight">
            Every deal, personally checked. No fine print surprises.
          </p>
          <Link
            to="/deals"
            className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-accent"
          >
            Browse all deals
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        </section>

        {/* Savings footer note */}
        <p className="pb-2 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {DEALS.length} deals · Avg savings {formatINR(650)}
        </p>
      </main>
    </AppShell>
  );
}
