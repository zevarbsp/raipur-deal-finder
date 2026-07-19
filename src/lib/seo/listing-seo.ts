import { notFound } from "@tanstack/react-router";
import { queryOptions } from "@tanstack/react-query";
import { getListingBySlug } from "@/lib/listings.functions";
import type { ListingDetail, VerticalConfig } from "@/lib/listings";

export const listingQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: ["listing", slug],
    queryFn: async () => {
      const row = await getListingBySlug({ data: { slug } });
      if (!row) throw notFound();
      return row;
    },
  });

export function buildListingHead(
  item: ListingDetail | undefined,
  config: VerticalConfig,
  basePath: string,
) {
  if (!item) {
    return {
      meta: [
        { title: `${config.title} — Raipur Deal` },
        { name: "robots", content: "noindex" },
      ],
    };
  }
  const title = `${item.title} — ${config.title} in Raipur | Raipur Deal`;
  const desc =
    item.summary ??
    item.description?.slice(0, 155) ??
    `${item.title} — ${config.title.toLowerCase()} available in ${item.area?.name ?? "Raipur"}.`;
  const url = `${basePath}/${item.slug}`;
  const image = item.cover_image_url ?? undefined;

  const meta: Array<{ name?: string; property?: string; content?: string; title?: string }> = [
    { title },
    { name: "description", content: desc },
    { property: "og:title", content: title },
    { property: "og:description", content: desc },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { name: "twitter:card", content: "summary_large_image" },
  ];
  if (image) {
    meta.push({ property: "og:image", content: image });
    meta.push({ name: "twitter:image", content: image });
  }

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": item.type === "events" ? "Event" : "Product",
    name: item.title,
    description: desc,
    image: image ?? undefined,
    url,
  };
  if (item.price != null) {
    jsonLd.offers = {
      "@type": "Offer",
      price: item.price,
      priceCurrency: item.currency ?? "INR",
      availability: "https://schema.org/InStock",
    };
  }
  if (item.rating_count && item.rating_count > 0) {
    jsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(item.rating_avg),
      reviewCount: item.rating_count,
    };
  }

  return {
    meta,
    links: [{ rel: "canonical", href: url }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(jsonLd),
      },
    ],
  };
}