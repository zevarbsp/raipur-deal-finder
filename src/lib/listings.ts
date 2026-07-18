import type { Database } from "@/integrations/supabase/types";

export type ListingRow = Database["public"]["Tables"]["listings"]["Row"];
export type ListingType = ListingRow["type"];

export type ListingListItem = Pick<
  ListingRow,
  | "id"
  | "slug"
  | "title"
  | "summary"
  | "type"
  | "price"
  | "original_price"
  | "price_unit"
  | "currency"
  | "cover_image_url"
  | "rating_avg"
  | "rating_count"
  | "is_featured"
  | "facets"
> & {
  category: { slug: string; name: string } | null;
  area: { slug: string; name: string } | null;
  merchant: {
    slug: string;
    name: string;
    is_verified: boolean;
    phone_e164: string | null;
    whatsapp_e164: string | null;
  } | null;
};

export type ListingDetail = ListingRow & {
  category: { slug: string; name: string } | null;
  area: { slug: string; name: string } | null;
  merchant: {
    id: string;
    slug: string;
    name: string;
    tagline: string | null;
    is_verified: boolean;
    phone_e164: string | null;
    whatsapp_e164: string | null;
    address: string | null;
    rating_avg: number;
    rating_count: number;
  } | null;
};

export const LISTING_LIST_COLUMNS =
  "id, slug, title, summary, type, price, original_price, price_unit, currency, cover_image_url, rating_avg, rating_count, is_featured, facets, category:categories(slug, name), area:areas(slug, name), merchant:merchants!inner(slug, name, is_verified, phone_e164, whatsapp_e164)";

export const LISTING_DETAIL_COLUMNS =
  "*, category:categories(slug, name), area:areas(slug, name), merchant:merchants!inner(id, slug, name, tagline, is_verified, phone_e164, whatsapp_e164, address, rating_avg, rating_count)";

export function formatINR(value: number | null | undefined): string {
  if (value == null) return "";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export function priceUnitLabel(unit: string | null | undefined): string {
  if (!unit || unit === "each") return "";
  const map: Record<string, string> = {
    per_visit: "/ visit",
    per_month: "/ month",
    per_day: "/ day",
    per_hour: "/ hour",
  };
  return map[unit] ?? `/ ${unit.replace(/_/g, " ")}`;
}

/** Sort options exposed in vertical listing UIs. */
export const LISTING_SORTS = [
  { key: "featured", label: "Featured" },
  { key: "price_low", label: "Price: low to high" },
  { key: "price_high", label: "Price: high to low" },
  { key: "rating", label: "Top rated" },
  { key: "newest", label: "Newest" },
] as const;

export type ListingSort = (typeof LISTING_SORTS)[number]["key"];

export interface VerticalConfig {
  key: string;
  type: ListingType;
  vertical: string; // categories vertical
  route: string;
  title: string;
  tagline: string;
  emptyLabel: string;
  contact: "buy" | "call" | "book" | "apply" | "rsvp" | "inquire";
}

export const VERTICALS: Record<string, VerticalConfig> = {
  marketplace: {
    key: "marketplace",
    type: "product",
    vertical: "marketplace",
    route: "/marketplace",
    title: "Marketplace",
    tagline: "Discover authentic products from Raipur's best shops.",
    emptyLabel: "products",
    contact: "buy",
  },
  services: {
    key: "services",
    type: "service",
    vertical: "services",
    route: "/services",
    title: "Services",
    tagline: "Verified home & personal services at your doorstep.",
    emptyLabel: "services",
    contact: "book",
  },
  property: {
    key: "property",
    type: "property",
    vertical: "property",
    route: "/property",
    title: "Property",
    tagline: "Buy, rent and lease homes, shops and plots across Raipur.",
    emptyLabel: "properties",
    contact: "inquire",
  },
  rentals: {
    key: "rentals",
    type: "rental",
    vertical: "rentals",
    route: "/rentals",
    title: "Rentals",
    tagline: "Vehicles, equipment, furniture — rent by day or month.",
    emptyLabel: "rentals",
    contact: "book",
  },
  "buy-sell": {
    key: "buy-sell",
    type: "classified",
    vertical: "classifieds",
    route: "/buy-sell",
    title: "Buy & Sell",
    tagline: "Second-hand deals across Raipur — safely, locally.",
    emptyLabel: "listings",
    contact: "call",
  },
  jobs: {
    key: "jobs",
    type: "job",
    vertical: "jobs",
    route: "/jobs",
    title: "Jobs",
    tagline: "Curated openings across Chhattisgarh's fastest-growing city.",
    emptyLabel: "jobs",
    contact: "apply",
  },
  events: {
    key: "events",
    type: "event",
    vertical: "events",
    route: "/events",
    title: "Events",
    tagline: "Concerts, meetups, workshops — what's on in Raipur.",
    emptyLabel: "events",
    contact: "rsvp",
  },
};