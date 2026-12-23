import { isDemoRecord, publicUrl, serializeJsonLd } from "@/lib/seo/local-seo";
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
  if (isDemoRecord(item) || item.type !== config.type) return { meta: [{ title: `${item.title} — Raipur Deal` }, { name: "robots", content: "noindex, follow" }] };
  const location = item.area?.name ? `${item.area.name}, Raipur` : "Raipur";
  const title = `${item.title} in ${location} | Raipur Deal`;
  const desc =
    item.summary ??
    item.description?.slice(0, 155) ??
    `${item.title} — ${config.title.toLowerCase()} available in ${item.area?.name ?? "Raipur"}.`;
  const url = publicUrl(`${basePath}/${item.slug}`);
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

  const product = item.type === "product" && item.price != null &&
    Number.isFinite(Number(item.price)) && Number(item.price) >= 0 &&
    (!item.price_unit || item.price_unit === "each") ? {
      "@context": "https://schema.org",
      "@type": "Product",
      name: item.title,
      description: desc,
      image: image ?? undefined,
      url,
      offers: { "@type": "Offer", price: Number(item.price), priceCurrency: item.currency || "INR", url },
    } : null;
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: publicUrl("/") },
      { "@type": "ListItem", position: 2, name: config.title, item: publicUrl(basePath) },
      { "@type": "ListItem", position: 3, name: item.title, item: url },
    ],
  };

  return {
    meta,
    links: [{ rel: "canonical", href: url }],
    scripts: [
      { type: "application/ld+json", children: serializeJsonLd(breadcrumbs) },
      ...(product ? [{ type: "application/ld+json", children: serializeJsonLd(product) }] : []),
    ],
  };
}