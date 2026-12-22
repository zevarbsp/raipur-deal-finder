import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  MapPin,
  Star,
  Phone,
  MessageCircle,
  Navigation,
  Share2,
  Calendar,
  Clock,
  Sparkles,
} from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import {
  getResortBySlug,
  AMENITY_LABEL,
  BADGE_LABEL,
  TAG_LABEL,
  type Resort,
} from "@/lib/resorts";

export const Route = createFileRoute("/resorts/$slug")({
  loader: ({ params }) => {
    const resort = getResortBySlug(params.slug);
    if (!resort) throw notFound();
    return { resort };
  },
  head: ({ loaderData }) => {
    const r = loaderData?.resort;
    if (!r) return { meta: [{ title: "Resort — Raipur Deal" }, { name: "robots", content: "noindex" }] };
    const title = `${r.name} — ${r.location} | Raipur Deal`;
    const desc = r.tagline;
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Resort",
      name: r.name,
      description: r.description,
      image: [r.coverImage],
      address: {
        "@type": "PostalAddress",
        streetAddress: r.location,
        addressLocality: "Raipur",
        addressRegion: "Chhattisgarh",
        addressCountry: "IN",
      },
      geo: { "@type": "GeoCoordinates", latitude: r.lat, longitude: r.lng },
      telephone: r.phone,
      priceRange: `₹${r.priceFrom}+`,
      amenityFeature: r.amenities.map((a) => ({
        "@type": "LocationFeatureSpecification",
        name: AMENITY_LABEL[a],
        value: true,
      })),
    };
    const faqJsonLd = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: r.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    };
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { property: "og:url", content: `https://raipurdeal.com/resorts/${r.slug}` },
        { property: "og:image", content: r.coverImage },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: r.coverImage },
      ],
      links: [{ rel: "canonical", href: `https://raipurdeal.com/resorts/${r.slug}` }],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(jsonLd) },
        { type: "application/ld+json", children: JSON.stringify(faqJsonLd) },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://raipurdeal.com/" },
              { "@type": "ListItem", position: 2, name: "Resorts", item: "https://raipurdeal.com/resorts" },
              { "@type": "ListItem", position: 3, name: r.name, item: `https://raipurdeal.com/resorts/${r.slug}` },
            ],
          }),
        },
      ],
    };
  },
  component: ResortDetail,
});

function ResortDetail() {
  const { resort: r } = Route.useLoaderData() as { resort: Resort };
  const [heroImg, setHeroImg] = useState(r.coverImage);
  const wa = `https://wa.me/${r.whatsapp}?text=${encodeURIComponent(
    `Hi, I'd like to book at ${r.name}.`,
  )}`;

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: r.name, text: r.tagline, url });
      } catch {}
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
    }
  };

  return (
    <SiteLayout>
      <div className="mx-auto max-w-5xl px-4 py-4 md:px-6 md:py-6">
        <Link
          to="/resorts"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> All resorts
        </Link>
      </div>

      {/* Gallery */}
      <div className="mx-auto max-w-5xl px-4 md:px-6">
        <div className="overflow-hidden rounded-2xl border border-border bg-muted">
          <img src={heroImg} alt={r.name} className="aspect-[16/9] w-full object-cover" />
        </div>
        {r.gallery.length > 1 && (
          <div className="mt-2 flex gap-2 overflow-x-auto">
            {r.gallery.map((g) => (
              <button
                key={g}
                onClick={() => setHeroImg(g)}
                className="size-16 shrink-0 overflow-hidden rounded-lg border border-border"
              >
                <img src={g} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Header */}
      <div className="mx-auto max-w-5xl px-4 pt-6 md:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-1.5">
              {r.badges.map((b) => (
                <span
                  key={b}
                  className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent"
                >
                  {BADGE_LABEL[b].emoji} {BADGE_LABEL[b].label}
                </span>
              ))}
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-4xl">{r.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{r.tagline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" /> {r.location} · {r.distanceKm} km from Raipur
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="size-3.5 fill-accent stroke-accent" /> {r.rating.toFixed(1)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" /> {r.openHours}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Starting at</div>
            <div className="text-2xl font-bold">₹{r.priceFrom.toLocaleString("en-IN")}</div>
            <div className="text-[10px] text-muted-foreground">{r.priceLabel}</div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-3 md:px-6">
        <div className="space-y-8 md:col-span-2">
          <Section title="About this resort">
            <p className="text-sm leading-relaxed text-muted-foreground">{r.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {r.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] text-muted-foreground"
                >
                  {TAG_LABEL[t]}
                </span>
              ))}
            </div>
          </Section>

          <Section title="Amenities">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {r.amenities.map((a) => (
                <div
                  key={a}
                  className="rounded-xl border border-border bg-card px-3 py-2 text-xs"
                >
                  {AMENITY_LABEL[a]}
                </div>
              ))}
            </div>
          </Section>

          <Section title="Room types & pricing">
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {r.roomTypes.map((rt) => (
                <div key={rt.name} className="flex items-center justify-between p-3 text-sm">
                  <div>
                    <p className="font-semibold">{rt.name}</p>
                    {rt.note && (
                      <p className="text-[11px] text-muted-foreground">{rt.note}</p>
                    )}
                  </div>
                  <span className="font-bold">₹{rt.price.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Activities & experiences">
            <ul className="grid grid-cols-2 gap-2 text-sm text-muted-foreground sm:grid-cols-3">
              {r.activities.map((a) => (
                <li key={a} className="rounded-lg bg-muted px-3 py-2">
                  {a}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Food & dining">
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              {r.food.map((f) => (
                <li key={f}>· {f}</li>
              ))}
            </ul>
          </Section>

          <Section title="Location">
            <div className="overflow-hidden rounded-xl border border-border">
              <iframe
                title={`${r.name} on map`}
                className="h-72 w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps?q=${r.lat},${r.lng}&output=embed`}
              />
            </div>
          </Section>

          <Section title="What's nearby">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NearbyList label="Attractions" items={r.nearby.attractions} />
              <NearbyList label="Restaurants" items={r.nearby.restaurants} />
              <NearbyList label="Cafes" items={r.nearby.cafes} />
              <NearbyList label="Petrol Pumps" items={r.nearby.petrol} />
              <NearbyList label="Hospitals" items={r.nearby.hospitals} />
            </div>
          </Section>

          <Section title="Reviews">
            <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
              Verified reviews coming soon. Be the first to review after your stay.
            </div>
          </Section>

          <Section title="FAQs">
            <div className="space-y-3">
              {r.faqs.map((f) => (
                <details
                  key={f.q}
                  className="group rounded-xl border border-border bg-card p-4"
                >
                  <summary className="cursor-pointer text-sm font-semibold">{f.q}</summary>
                  <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </Section>

          <Section title={<span className="inline-flex items-center gap-1.5"><Sparkles className="size-4 text-accent" /> AI Travel Tips</span>}>
            <ul className="space-y-2 rounded-xl border border-accent/20 bg-accent/5 p-4 text-sm text-foreground/80">
              {r.aiTips.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="text-accent">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        {/* Sticky sidebar (desktop) */}
        <aside className="md:sticky md:top-24 md:self-start">
          <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              <Calendar className="size-4" /> Book Now
            </a>
            <div className="grid grid-cols-3 gap-2">
              <a
                href={`tel:${r.phone}`}
                className="flex items-center justify-center gap-1 rounded-full border border-border py-2 text-xs font-semibold hover:bg-muted"
              >
                <Phone className="size-3.5" /> Call
              </a>
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1 rounded-full border border-border py-2 text-xs font-semibold hover:bg-muted"
              >
                <MessageCircle className="size-3.5" /> Chat
              </a>
              <a
                href={r.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1 rounded-full border border-border py-2 text-xs font-semibold hover:bg-muted"
              >
                <Navigation className="size-3.5" /> Map
              </a>
            </div>
            <button
              onClick={share}
              className="flex w-full items-center justify-center gap-1.5 rounded-full border border-border py-2 text-xs font-semibold hover:bg-muted"
            >
              <Share2 className="size-3.5" /> Share
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile sticky action bar */}
      <div className="fixed inset-x-0 bottom-16 z-30 grid grid-cols-4 gap-1.5 border-t border-border bg-background/95 px-3 py-2 shadow-lg backdrop-blur md:hidden">
        <a
          href={`tel:${r.phone}`}
          className="flex items-center justify-center gap-1 rounded-full border border-border py-2 text-xs font-semibold"
        >
          <Phone className="size-3.5" />
        </a>
        <a
          href={wa}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1 rounded-full border border-border py-2 text-xs font-semibold"
        >
          <MessageCircle className="size-3.5" />
        </a>
        <a
          href={r.mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1 rounded-full border border-border py-2 text-xs font-semibold"
        >
          <Navigation className="size-3.5" />
        </a>
        <a
          href={wa}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1 rounded-full bg-emerald-500 py-2 text-xs font-semibold text-white"
        >
          Book
        </a>
      </div>
    </SiteLayout>
  );
}

function Section({
  title,
  children,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 text-base font-bold tracking-tight md:text-lg">{title}</h2>
      {children}
    </section>
  );
}

function NearbyList({ label, items }: { label: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <ul className="space-y-1 text-sm">
        {items.map((i) => (
          <li key={i}>· {i}</li>
        ))}
      </ul>
    </div>
  );
}