import { areaDirectorySlug } from "@/lib/seo/local-seo";
import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { RESORTS } from "@/lib/resorts";

// Search engines require absolute canonical URLs in a sitemap.
const BASE_URL = "https://raipurdeal.com";

interface Entry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

const STATIC_ENTRIES: Entry[] = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/shops", changefreq: "daily", priority: "0.9" },
  { path: "/marketplace", changefreq: "daily", priority: "0.9" },
  { path: "/services", changefreq: "daily", priority: "0.9" },
  { path: "/property", changefreq: "daily", priority: "0.8" },
  { path: "/rentals", changefreq: "daily", priority: "0.8" },
  { path: "/buy-sell", changefreq: "daily", priority: "0.8" },
  { path: "/jobs", changefreq: "daily", priority: "0.8" },
  { path: "/events", changefreq: "daily", priority: "0.8" },
  { path: "/restaurants", changefreq: "daily", priority: "0.8" },
  { path: "/resorts", changefreq: "weekly", priority: "0.8" },
  { path: "/places", changefreq: "weekly", priority: "0.7" },
  { path: "/trip-planner", changefreq: "weekly", priority: "0.6" },
  { path: "/directory", changefreq: "weekly", priority: "0.7" },
  { path: "/phone-directory", changefreq: "weekly", priority: "0.6" },
  { path: "/blog", changefreq: "weekly", priority: "0.7" },
  { path: "/about", changefreq: "monthly", priority: "0.4" },
  { path: "/contact", changefreq: "monthly", priority: "0.4" },
  { path: "/privacy", changefreq: "yearly", priority: "0.2" },
  { path: "/terms", changefreq: "yearly", priority: "0.2" },
];

const VERTICAL_PATH: Record<string, string> = {
  product: "/marketplace",
  service: "/services",
  property: "/property",
  rental: "/rentals",
  classified: "/buy-sell",
  job: "/jobs",
  event: "/events",
};

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const url = process.env.SUPABASE_URL!;
        const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
        const supabase = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
        });

        const entries: Entry[] = [...STATIC_ENTRIES];

        // Resorts (static dataset in src/lib/resorts.ts — no DB backing yet)
        for (const r of RESORTS) {
          entries.push({
            path: `/resorts/${r.slug}`,
            changefreq: "weekly",
            priority: "0.6",
          });
        }

        // Shops (merchants)
        const { data: shops } = await supabase
          .from("merchants")
          .select("slug, updated_at, area:areas(slug, city, is_active)")
          .ilike("city", "raipur")
          .eq("status", "approved")
          .eq("is_published", true)
          .eq("is_demo", false)
          .or("facets->>seed.is.null,facets->>seed.neq.demo")
          .is("deleted_at", null)
          .order("updated_at", { ascending: false })
          .limit(5000);
        const populatedAreas = new Set<string>();
        for (const row of shops ?? []) {
          const area = Array.isArray(row.area) ? row.area[0] : row.area;
          if (area?.is_active && area.city?.toLowerCase() === "raipur" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(area.slug) && area.slug.length <= 60) populatedAreas.add(area.slug);
          entries.push({
            path: `/shops/${row.slug}`,
            lastmod: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
            changefreq: "weekly",
            priority: "0.7",
          });
        }

        for (const slug of populatedAreas) entries.push({ path: `/directory/${areaDirectorySlug(slug)}`, changefreq: "weekly", priority: "0.7" });

        // Listings (all verticals)
        const { data: listings } = await supabase
          .from("listings")
          .select("slug, type, updated_at")
          .eq("status", "approved")
          .eq("is_published", true)
          .eq("is_demo", false)
          .or("facets->>seed.is.null,facets->>seed.neq.demo")
          .is("deleted_at", null)
          .order("updated_at", { ascending: false })
          .limit(10000);
        for (const row of listings ?? []) {
          const base = VERTICAL_PATH[row.type as string];
          if (!base) continue;
          entries.push({
            path: `${base}/${row.slug}`,
            lastmod: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
            changefreq: "weekly",
            priority: "0.6",
          });
        }

        // Blog posts
        const { data: posts } = await supabase
          .from("blog_posts")
          .select("slug, updated_at, published_at")
          .eq("is_published", true)
          .order("published_at", { ascending: false })
          .limit(2000);
        for (const row of posts ?? []) {
          const lm = row.updated_at ?? row.published_at;
          entries.push({
            path: `/blog/${row.slug}`,
            lastmod: lm ? new Date(lm).toISOString() : undefined,
            changefreq: "monthly",
            priority: "0.6",
          });
        }

        const urls = Array.from(new Map(entries.map((e) => [e.path, e])).values()).map((e) => {
          const loc = `${BASE_URL}${e.path}`;
          const parts = [
            `  <url>`,
            `    <loc>${xmlEscape(loc)}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ].filter(Boolean);
          return parts.join("\n");
        });

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=1800, s-maxage=1800",
          },
        });
      },
    },
  },
});