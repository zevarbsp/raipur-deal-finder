import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { RESORTS } from "@/lib/resorts";

// Relative base — crawlers resolve against the current host.
// Once a custom domain is set, replace with an absolute URL.
const BASE_URL = "";

interface Entry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

const STATIC_ENTRIES: Entry[] = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/shops", changefreq: "daily", priority: "0.9" },
  { path: "/shopping", changefreq: "daily", priority: "0.9" },
  { path: "/marketplace", changefreq: "daily", priority: "0.9" },
  { path: "/services", changefreq: "daily", priority: "0.9" },
  { path: "/property", changefreq: "daily", priority: "0.8" },
  { path: "/rentals", changefreq: "daily", priority: "0.8" },
  { path: "/buy-sell", changefreq: "daily", priority: "0.8" },
  { path: "/jobs", changefreq: "daily", priority: "0.8" },
  { path: "/events", changefreq: "daily", priority: "0.8" },
  { path: "/deals", changefreq: "daily", priority: "0.9" },
  { path: "/restaurants", changefreq: "daily", priority: "0.8" },
  { path: "/resorts", changefreq: "weekly", priority: "0.8" },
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
  marketplace: "/marketplace",
  services: "/services",
  property: "/property",
  rentals: "/rentals",
  classifieds: "/buy-sell",
  jobs: "/jobs",
  events: "/events",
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
          .select("slug, updated_at")
          .eq("status", "approved")
          .is("deleted_at", null)
          .order("updated_at", { ascending: false })
          .limit(5000);
        for (const row of shops ?? []) {
          entries.push({
            path: `/shops/${row.slug}`,
            lastmod: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
            changefreq: "weekly",
            priority: "0.7",
          });
        }

        // Listings (all verticals)
        const { data: listings } = await supabase
          .from("listings")
          .select("slug, type, updated_at")
          .eq("status", "approved")
          .eq("is_published", true)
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

        const urls = entries.map((e) => {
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