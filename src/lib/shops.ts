import type { Database } from "@/integrations/supabase/types";

export type MerchantRow = Database["public"]["Tables"]["merchants"]["Row"];
export type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
export type AreaRow = Database["public"]["Tables"]["areas"]["Row"];

export type MerchantListItem = Pick<
  MerchantRow,
  | "id"
  | "slug"
  | "name"
  | "tagline"
  | "cover_image_url"
  | "logo_url"
  | "rating_avg"
  | "rating_count"
  | "is_verified"
  | "city"
> & {
  category: Pick<CategoryRow, "slug" | "name"> | null;
  area: Pick<AreaRow, "slug" | "name"> | null;
};

export type MerchantDetail = MerchantRow & {
  category: Pick<CategoryRow, "slug" | "name" | "icon"> | null;
  area: Pick<AreaRow, "slug" | "name"> | null;
};

export const SHOP_LIST_COLUMNS =
  "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, category:categories(slug, name), area:areas(slug, name)";

export const SHOP_DETAIL_COLUMNS =
  "*, category:categories(slug, name, icon), area:areas(slug, name)";

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

/** Bucket for merchant cover / gallery images. Private + RLS-scoped. */
export const MERCHANT_MEDIA_BUCKET = "merchant-media";

/** Signed-URL lifetime for stored merchant images (2 years — Supabase max). */
export const MERCHANT_MEDIA_SIGNED_TTL = 60 * 60 * 24 * 365 * 2;

/** Allowed image mime types for merchant uploads. */
export const MERCHANT_IMAGE_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

/** Max upload size in bytes (mirrors storage RLS policy). */
export const MERCHANT_IMAGE_MAX_BYTES = 3 * 1024 * 1024;

/** Merchant vertical labels for UI. */
export const VERTICAL_LABEL: Record<string, string> = {
  shops: "Shop",
  restaurants: "Restaurant",
  services: "Service",
  property: "Property",
  rentals: "Rental",
  marketplace: "Marketplace",
  jobs: "Jobs",
  events: "Event",
};