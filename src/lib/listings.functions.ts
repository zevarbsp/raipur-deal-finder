import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import {
  LISTING_DETAIL_COLUMNS,
  LISTING_LIST_COLUMNS,
  type ListingDetail,
  type ListingListItem,
  type ListingType,
} from "./listings";

function publicClient() {
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        storage: undefined,
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}

const LISTING_TYPES: readonly ListingType[] = [
  "product",
  "service",
  "property",
  "rental",
  "classified",
  "job",
  "event",
  "menu_item",
] as const;

const ListInput = z.object({
  type: z.enum(LISTING_TYPES as unknown as [ListingType, ...ListingType[]]),
  category: z.string().trim().min(1).max(60).optional(),
  area: z.string().trim().min(1).max(60).optional(),
  search: z.string().trim().max(80).optional(),
  sort: z
    .enum(["featured", "price_low", "price_high", "rating", "newest"])
    .optional(),
  min_price: z.number().nonnegative().optional(),
  max_price: z.number().nonnegative().optional(),
  verified_only: z.boolean().optional(),
  min_rating: z.number().min(0).max(5).optional(),
  limit: z.number().int().min(1).max(60).optional(),
});

export const listListings = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => ListInput.parse(data))
  .handler(async ({ data }): Promise<ListingListItem[]> => {
    const supabase = publicClient();
    let q = supabase
      .from("listings")
      .select(LISTING_LIST_COLUMNS)
      .eq("type", data.type)
      .eq("status", "approved")
      .eq("is_published", true)
      .eq("is_demo", false)
      .or("facets->>seed.is.null,facets->>seed.neq.demo")
      .is("deleted_at", null)
      .limit(data.limit ?? 40);

    if (data.search) q = q.ilike("title", `%${data.search}%`);
    if (data.min_price != null) q = q.gte("price", data.min_price);
    if (data.max_price != null) q = q.lte("price", data.max_price);
    if (data.min_rating != null) q = q.gte("rating_avg", data.min_rating);

    if (data.category) {
      const { data: cat } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", data.category)
        .maybeSingle();
      if (!cat) return [];
      q = q.eq("category_id", cat.id);
    }
    if (data.area) {
      const { data: area } = await supabase
        .from("areas")
        .select("id")
        .eq("slug", data.area)
        .maybeSingle();
      if (!area) return [];
      q = q.eq("area_id", area.id);
    }

    switch (data.sort) {
      case "price_low":
        q = q.order("price", { ascending: true, nullsFirst: false });
        break;
      case "price_high":
        q = q.order("price", { ascending: false, nullsFirst: false });
        break;
      case "rating":
        q = q.order("rating_avg", { ascending: false });
        break;
      case "newest":
        q = q.order("created_at", { ascending: false });
        break;
      default:
        q = q
          .order("is_featured", { ascending: false })
          .order("rating_avg", { ascending: false })
          .order("created_at", { ascending: false });
    }

    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    let items = (rows ?? []) as unknown as ListingListItem[];
    if (data.verified_only) items = items.filter((l) => l.merchant?.is_verified);
    return items;
  });

export const getListingBySlug = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ slug: z.string().trim().min(1).max(120) }).parse(data),
  )
  .handler(async ({ data }): Promise<ListingDetail | null> => {
    const supabase = publicClient();
    const { data: row, error } = await supabase
      .from("listings")
      .select(LISTING_DETAIL_COLUMNS)
      .eq("slug", data.slug)
      .eq("status", "approved")
      .eq("is_published", true)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (row as unknown as ListingDetail | null) ?? null;
  });

export const listCategoriesByVertical = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ vertical: z.string().trim().min(1).max(40) }).parse(data),
  )
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: rows, error } = await supabase
      .from("categories")
      .select("slug, name, icon, sort_order")
      .eq("vertical", data.vertical as Database["public"]["Enums"]["vertical"])
      .eq("is_active", true)
      .order("sort_order");
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const listAllAreas = createServerFn({ method: "GET" }).handler(
  async () => {
    const supabase = publicClient();
    const { data, error } = await supabase
      .from("areas")
      .select("slug, name")
      .eq("is_active", true)
      .order("sort_order");
    if (error) throw new Error(error.message);
    return data ?? [];
  },
);

/** Universal search across listings + merchants. */
export const universalSearch = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ q: z.string().trim().min(1).max(80) }).parse(data),
  )
  .handler(async ({ data }) => {
    const supabase = publicClient();
    // Escape ILIKE wildcards so user input can't blow up the query
    const term = data.q.replace(/[%_]/g, (m) => `\\${m}`);
    const like = `%${term}%`;
    const [listings, merchants] = await Promise.all([
      supabase
        .from("listings")
        .select(LISTING_LIST_COLUMNS)
        .ilike("title", like)
        .eq("status", "approved")
        .eq("is_published", true)
        .is("deleted_at", null)
        .limit(24),
      supabase
        .from("merchants")
        .select(
          "id, slug, name, tagline, cover_image_url, rating_avg, rating_count, is_verified, vertical, category:categories(slug, name), area:areas(slug, name)",
        )
        // Search across name, tagline, description, address (all trigram-indexed)
        .or(
          [
            `name.ilike.${like}`,
            `tagline.ilike.${like}`,
            `description.ilike.${like}`,
            `address.ilike.${like}`,
          ].join(","),
        )
        .eq("status", "approved")
        .eq("is_published", true)
        .is("deleted_at", null)
        .order("is_verified", { ascending: false })
        .order("rating_avg", { ascending: false })
        .limit(12),
    ]);
    if (listings.error) throw new Error(listings.error.message);
    if (merchants.error) throw new Error(merchants.error.message);
    return {
      listings: (listings.data ?? []) as unknown as ListingListItem[],
      merchants: merchants.data ?? [],
    };
  });

/** Merchants filtered by vertical (used for /restaurants, business directory hubs). */
export const listMerchantsByVertical = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z
      .object({
        vertical: z.string().trim().min(1).max(40),
        category: z.string().trim().min(1).max(60).optional(),
        area: z.string().trim().min(1).max(60).optional(),
        search: z.string().trim().max(80).optional(),
        limit: z.number().int().min(1).max(60).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const supabase = publicClient();
    let q = supabase
      .from("merchants")
      .select(
        "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, facets, category:categories(slug, name), area:areas(slug, name)",
      )
      .eq("vertical", data.vertical as Database["public"]["Enums"]["vertical"])
      .eq("status", "approved")
      .eq("is_published", true)
      .is("deleted_at", null)
      .order("is_verified", { ascending: false })
      .order("rating_avg", { ascending: false })
      .limit(data.limit ?? 40);
    if (data.search) q = q.ilike("name", `%${data.search}%`);
    if (data.category) {
      const { data: cat } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", data.category)
        .maybeSingle();
      if (!cat) return [];
      q = q.eq("category_id", cat.id);
    }
    if (data.area) {
      const { data: area } = await supabase
        .from("areas")
        .select("id")
        .eq("slug", data.area)
        .maybeSingle();
      if (!area) return [];
      q = q.eq("area_id", area.id);
    }
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return rows ?? [];
  });