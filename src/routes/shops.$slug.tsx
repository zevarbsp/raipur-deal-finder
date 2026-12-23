import { isDemoRecord, publicUrl, serializeJsonLd } from "@/lib/seo/local-seo";
import {
  createFileRoute,
  Link,
  notFound,
  useRouter,
} from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  Globe,
  MapPin,
  Phone,
  Star,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { getShopBySlug } from "@/lib/shops.functions";

const shopQO = (slug: string) =>
  queryOptions({
    queryKey: ["shops", "detail", slug],
    queryFn: async () => {
      const row = await getShopBySlug({ data: { slug } });
      if (!row) throw notFound();
      return row;
    },
  });

export const Route = createFileRoute("/shops/$slug")({
  loader: async ({ context, params }) => {
    const row = await context.queryClient.ensureQueryData(shopQO(params.slug));
    return { shop: row };
  },
  head: ({ loaderData }) => {
    const shop = loaderData?.shop;
    if (!shop) {
      return {
        meta: [{ title: "Shop — Raipur Deal" }, { name: "robots", content: "noindex" }],
      };
    }
    if (isDemoRecord(shop) || shop.deleted_at) return { meta: [{ title: `${shop.name} — Raipur Deal` }, { name: "robots", content: "noindex, follow" }] };
    const location = shop.area?.name ? `${shop.area.name}, Raipur` : "Raipur";
    const title = `${shop.name} in ${location} | Raipur Deal`;
    const desc =
      shop.tagline ??
      shop.description?.slice(0, 155) ??
      `${shop.name} in ${shop.area?.name ?? "Raipur"}. Contact, address and reviews on Raipur Deal.`;
    const image = shop.cover_image_url ?? shop.logo_url ?? undefined;
    const meta = [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "business.business" },
      { property: "og:url", content: publicUrl(`/shops/${shop.slug}`) },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (image) {
      meta.push({ property: "og:image", content: image });
      meta.push({ name: "twitter:image", content: image });
    }
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: shop.name,
      description: shop.description ?? shop.tagline ?? undefined,
      image: image ?? undefined,
      address: {
        "@type": "PostalAddress",
        streetAddress: shop.address ?? undefined,
        addressLocality: shop.city || "Raipur",
        addressRegion: "Chhattisgarh",
        addressCountry: "IN",
      },
      telephone: shop.phone_e164 ?? undefined,
      url: publicUrl(`/shops/${shop.slug}`),

    };
    return {
      meta,
      links: [{ rel: "canonical", href: publicUrl(`/shops/${shop.slug}`) }],
      scripts: [
        ...(shop.address ? [{ type: "application/ld+json", children: serializeJsonLd(jsonLd) }] : []),
        {
          type: "application/ld+json",
          children: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: publicUrl("/") },
              { "@type": "ListItem", position: 2, name: "Shops", item: publicUrl("/shops") },
              { "@type": "ListItem", position: 3, name: shop.name, item: publicUrl(`/shops/${shop.slug}`) },
            ],
          }),
        },
      ],
    };
  },
  errorComponent: ShopErrorComponent,
  notFoundComponent: ShopNotFoundComponent,
  component: ShopDetail,
});

function ShopErrorComponent({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const router = useRouter();
  return (
    <AppShell>
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <h1 className="text-xl font-semibold">Couldn't load this shop</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button
          type="button"
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background"
        >
          Try again
        </button>
      </div>
    </AppShell>
  );
}

function ShopNotFoundComponent() {
  const { slug } = Route.useParams();
  return (
    <AppShell>
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <h1 className="text-xl font-semibold">Shop not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          No published business matches “{slug}”.
        </p>
        <Link
          to="/shops"
          className="mt-6 inline-flex rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background"
        >
          Browse all shops
        </Link>
      </div>
    </AppShell>
  );
}

function ShopDetail() {
  const { slug } = Route.useParams();
  const { data: shop } = useSuspenseQuery(shopQO(slug));

  const cover =
    shop.cover_image_url ?? shop.logo_url ?? "/placeholder.svg";
  const waHref = shop.whatsapp_e164
    ? `https://wa.me/${shop.whatsapp_e164.replace(/[^0-9]/g, "")}`
    : null;
  const telHref = shop.phone_e164 ? `tel:${shop.phone_e164}` : null;

  return (
    <AppShell>
      <div className="relative">
        <div className="relative h-64 w-full overflow-hidden bg-muted">
          <img
            src={cover}
            alt={shop.name}
            className="size-full object-cover"
          />
          <Link
            to="/shops"
            aria-label="Back"
            className="absolute left-4 top-4 grid size-10 place-items-center rounded-full bg-background/90 backdrop-blur"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
        </div>

        <main className="px-5 pb-32 pt-5">
          <p className="font-mono text-[10px] uppercase tracking-tighter text-muted-foreground">
            {shop.category?.name ?? "Shop"} ·{" "}
            {shop.area?.name ?? shop.city}
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
            {shop.name}
            {shop.is_verified && (
              <BadgeCheck
                className="size-5 text-accent"
                aria-label="Verified business"
              />
            )}
          </h1>
          {shop.tagline && (
            <p className="mt-1 text-sm text-muted-foreground">{shop.tagline}</p>
          )}

          {shop.rating_count > 0 && (
            <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-xs font-semibold ring-1 ring-border">
              <Star className="size-3 fill-accent stroke-accent" aria-hidden />
              {Number(shop.rating_avg).toFixed(1)}
              <span className="text-muted-foreground">
                ({shop.rating_count} reviews)
              </span>
            </div>
          )}

          {shop.description && (
            <section className="mt-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                About
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground">
                {shop.description}
              </p>
            </section>
          )}

          <section className="mt-6 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Contact & location
            </h2>
            {shop.address && (
              <div className="flex items-start gap-3 rounded-2xl bg-card p-4 ring-1 ring-border">
                <MapPin className="mt-0.5 size-4 text-foreground" aria-hidden />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {shop.address}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {shop.area?.name ?? shop.city}
                  </p>
                </div>
              </div>
            )}
            {shop.website && (
              <a
                href={shop.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-border"
              >
                <Globe className="size-4 text-foreground" aria-hidden />
                <span className="text-sm font-semibold text-foreground">
                  {shop.website.replace(/^https?:\/\//, "")}
                </span>
              </a>
            )}
          </section>
        </main>
      </div>

      {(waHref || telHref) && (
        <div className="fixed bottom-24 left-1/2 z-40 w-[92%] max-w-[380px] -translate-x-1/2 rounded-full bg-foreground p-2 shadow-xl backdrop-blur">
          <div className="grid grid-cols-2 gap-2">
            {telHref && (
              <a
                href={telHref}
                className="flex items-center justify-center gap-1.5 rounded-full bg-background/10 py-3 text-xs font-semibold text-background"
              >
                <Phone className="size-3.5" aria-hidden />
                Call
              </a>
            )}
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-full bg-accent py-3 text-xs font-semibold text-accent-foreground"
              >
                WhatsApp
              </a>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}