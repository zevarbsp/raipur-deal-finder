import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Heart, Share2, Star, MapPin, Clock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { getDealBySlug, formatINR, DEALS } from "@/lib/deals";
import { ListingCard } from "@/components/shared/ListingCard";

export const Route = createFileRoute("/deals/$slug")({
  loader: ({ params }) => {
    const deal = getDealBySlug(params.slug);
    if (!deal) throw notFound();
    return { deal };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Deal not found — Raipur Deal" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const d = loaderData.deal;
    const title = `${d.headline} at ${d.merchant} — ${d.neighborhood}, Raipur`;
    const description = `${d.merchant} in ${d.neighborhood}, Raipur. ${d.headline}. Rated ${d.rating}★ by ${d.reviewCount} guests.`;
    const url = `https://raipurdeal.com/deals/${d.slug}`;
    const breadcrumbs = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://raipurdeal.com/" },
        { "@type": "ListItem", position: 2, name: "Deals", item: "https://raipurdeal.com/deals" },
        { "@type": "ListItem", position: 3, name: d.merchant, item: url },
      ],
    };
    return {
      meta: [
        { title },
        { name: "robots", content: "noindex, follow" },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { property: "og:image", content: d.image },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: d.image },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(breadcrumbs) },
      ],
    };
  },
  notFoundComponent: DealNotFound,
  errorComponent: DealError,
  component: DealDetail,
});

function DealDetail() {
  const { deal } = Route.useLoaderData();
  const related = DEALS.filter(
    (d) => d.slug !== deal.slug && d.category === deal.category,
  ).slice(0, 3);

  return (
    <AppShell>
      {/* Hero image with floating header */}
      <div className="relative">
        <img
          src={deal.image}
          alt={deal.merchant}
          width={800}
          height={600}
          className="aspect-[4/3] w-full object-cover"
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <Link
            to="/deals"
            aria-label="Back"
            className="grid size-10 place-items-center rounded-full bg-background/90 backdrop-blur-sm"
          >
            <ArrowLeft className="size-4 text-foreground" aria-hidden />
          </Link>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Share deal"
              className="grid size-10 place-items-center rounded-full bg-background/90 backdrop-blur-sm"
            >
              <Share2 className="size-4 text-foreground" aria-hidden />
            </button>
            <button
              type="button"
              aria-label={`Save ${deal.merchant}`}
              className="grid size-10 place-items-center rounded-full bg-background/90 backdrop-blur-sm"
            >
              <Heart className="size-4 text-foreground" aria-hidden />
            </button>
          </div>
        </div>
      </div>

      <main className="space-y-8 px-5 pt-6">
        {/* Title block */}
        <section>
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            {deal.category} · {deal.neighborhood}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {deal.merchant}
          </h1>
          <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1 font-semibold text-foreground">
              <Star className="size-4 fill-accent stroke-accent" aria-hidden />
              {deal.rating}
            </span>
            <span aria-hidden>·</span>
            <span>{deal.reviewCount} reviews</span>
            <span aria-hidden>·</span>
            <span>{deal.distanceKm} km away</span>
          </div>
        </section>

        {/* Offer card */}
        <section
          aria-labelledby="offer-title"
          className="rounded-3xl bg-foreground p-6 text-background"
        >
          <p className="mb-3 w-fit rounded-full bg-accent px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
            {deal.offerPct}% off
          </p>
          <h2
            id="offer-title"
            className="mb-4 font-serif text-2xl italic leading-tight"
          >
            {deal.headline}
          </h2>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold tracking-tight">
              {formatINR(deal.priceNow)}
            </span>
            <span className="text-sm text-background/50 line-through">
              {formatINR(deal.priceWas)}
            </span>
          </div>
          <p className="mt-2 text-xs text-background/60">
            You save {formatINR(deal.priceWas - deal.priceNow)}
          </p>
        </section>

        {/* Perks */}
        <section aria-labelledby="perks-title">
          <h3
            id="perks-title"
            className="mb-4 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground"
          >
            What you get
          </h3>
          <ul className="space-y-3">
            {deal.perks.map((p: string) => (
              <li key={p} className="flex items-start gap-3">
                <span
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                  aria-hidden
                />
                <p className="text-sm text-foreground">{p}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Merchant info */}
        <section
          aria-labelledby="merchant-title"
          className="rounded-2xl border border-border bg-card p-5"
        >
          <h3
            id="merchant-title"
            className="mb-4 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground"
          >
            Merchant details
          </h3>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-3">
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-accent"
                aria-hidden
              />
              <span className="text-foreground">{deal.address}</span>
            </li>
            <li className="flex items-start gap-3">
              <Clock
                className="mt-0.5 size-4 shrink-0 text-accent"
                aria-hidden
              />
              <span className="text-foreground">{deal.hours}</span>
            </li>
          </ul>
        </section>

        {/* Terms */}
        <section aria-labelledby="terms-title">
          <h3
            id="terms-title"
            className="mb-4 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground"
          >
            Terms & conditions
          </h3>
          <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
            {deal.terms.map((t: string) => (
              <li key={t}>· {t}</li>
            ))}
          </ul>
        </section>

        {/* Related */}
        {related.length > 0 && (
          <section aria-labelledby="related-title">
            <h3
              id="related-title"
              className="mb-4 text-lg font-bold tracking-tight text-foreground"
            >
              Similar deals
            </h3>
            <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
              {related.map((d) => (
                <ListingCard key={d.slug} deal={d} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Sticky claim CTA */}
      <div className="fixed bottom-24 left-1/2 z-40 w-[92%] max-w-[420px] -translate-x-1/2 px-2">
        <button
          type="button"
          className="flex w-full items-center justify-between rounded-2xl bg-accent px-5 py-4 text-sm font-bold text-accent-foreground shadow-2xl shadow-accent/30 transition-transform active:scale-[0.98]"
        >
          <span>Claim this deal</span>
          <span className="font-mono text-xs uppercase tracking-wider">
            {formatINR(deal.priceNow)}
          </span>
        </button>
      </div>
    </AppShell>
  );
}

function DealNotFound() {
  return (
    <AppShell>
      <div className="flex min-h-[80dvh] flex-col items-center justify-center px-6 text-center">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          404
        </p>
        <h1 className="mb-2 font-serif text-3xl italic text-foreground">
          Deal not found
        </h1>
        <p className="mb-6 max-w-xs text-sm text-muted-foreground">
          This offer may have expired or moved. Browse the latest curated deals
          instead.
        </p>
        <Link
          to="/deals"
          className="rounded-2xl bg-foreground px-5 py-3 text-sm font-semibold text-background"
        >
          Browse all deals
        </Link>
      </div>
    </AppShell>
  );
}

function DealError({ reset }: { error: Error; reset: () => void }) {
  return (
    <AppShell>
      <div className="flex min-h-[80dvh] flex-col items-center justify-center px-6 text-center">
        <h1 className="mb-2 font-serif text-2xl italic text-foreground">
          Something went wrong
        </h1>
        <p className="mb-6 max-w-xs text-sm text-muted-foreground">
          We couldn't load this deal. Try again in a moment.
        </p>
        <button
          type="button"
          onClick={reset}
          className="rounded-2xl bg-foreground px-5 py-3 text-sm font-semibold text-background"
        >
          Try again
        </button>
      </div>
    </AppShell>
  );
}