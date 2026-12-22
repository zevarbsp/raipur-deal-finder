export const SITE_ORIGIN = "https://raipurdeal.com";
export function publicUrl(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error("Expected site-relative path");
  return SITE_ORIGIN + path;
}
export function localPageHead(path: string, title: string, description: string, noindex = false) {
  const url = publicUrl(path);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(noindex ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
export function areaDirectorySlug(slug: string): string { return "area-" + slug; }
export function areaSlugFromDirectorySlug(slug: string): string | undefined {
  return /^area-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 65 ? slug.slice(5) : undefined;
}
export function isDemoRecord(row: { is_demo?: boolean; facets?: unknown }): boolean {
  return row.is_demo === true || (!!row.facets && typeof row.facets === "object" && !Array.isArray(row.facets) && (row.facets as Record<string, unknown>).seed === "demo");
}
export function serializeJsonLd(value: unknown): string {
  return (JSON.stringify(value) ?? "null").replace(/</g, "\\u003c");
}
