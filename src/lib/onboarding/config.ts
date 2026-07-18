import type { Database } from "@/integrations/supabase/types";

export type Vertical = Database["public"]["Enums"]["vertical"];
export type DocKind = Database["public"]["Enums"]["vendor_doc_kind"];

/** Verticals we support in the vendor onboarding wizard. */
export const VERTICALS: {
  vertical: Vertical;
  label: string;
  tagline: string;
  emoji: string;
  requiredDocs: DocKind[];
  hasHours: boolean;
}[] = [
  {
    vertical: "shops",
    label: "Business / Shop",
    tagline: "Retail store, office or general business",
    emoji: "🏬",
    requiredDocs: ["gst", "pan"],
    hasHours: true,
  },
  {
    vertical: "restaurants",
    label: "Restaurant / Cafe",
    tagline: "Restaurant, cafe, cloud kitchen, bakery",
    emoji: "🍽️",
    requiredDocs: ["fssai", "gst", "pan"],
    hasHours: true,
  },
  {
    vertical: "services",
    label: "Service Provider",
    tagline: "Home services, professionals, repair, wellness",
    emoji: "🛠️",
    requiredDocs: ["pan", "trade_license"],
    hasHours: true,
  },
  {
    vertical: "property",
    label: "Property",
    tagline: "Builder, real-estate agency, project listing",
    emoji: "🏢",
    requiredDocs: ["rera", "pan"],
    hasHours: true,
  },
  {
    vertical: "rentals",
    label: "Rental",
    tagline: "Vehicle, equipment, PG, or short-term rental",
    emoji: "🔑",
    requiredDocs: ["pan"],
    hasHours: true,
  },
  {
    vertical: "jobs",
    label: "Job Recruiter",
    tagline: "Employer or staffing agency posting jobs",
    emoji: "💼",
    requiredDocs: ["gst", "pan"],
    hasHours: false,
  },
  {
    vertical: "events",
    label: "Event Organizer",
    tagline: "Concerts, workshops, expos, weddings",
    emoji: "🎪",
    requiredDocs: ["pan"],
    hasHours: false,
  },
];

export function getVerticalConfig(v: Vertical) {
  return VERTICALS.find((x) => x.vertical === v) ?? VERTICALS[0];
}

export const DOC_LABEL: Record<DocKind, string> = {
  gst: "GST Certificate",
  pan: "PAN Card",
  aadhaar: "Aadhaar Card",
  license: "Business License",
  fssai: "FSSAI License",
  rera: "RERA Registration",
  trade_license: "Trade License",
  other: "Other document",
};

/** Wizard step keys. Universal list; some steps are skipped per vertical. */
export const STEP_KEYS = [
  "category",
  "business",
  "owner",
  "address",
  "location",
  "hours",
  "gallery",
  "documents",
  "plan",
  "review",
] as const;

export type StepKey = (typeof STEP_KEYS)[number];

export const STEP_LABEL: Record<StepKey, string> = {
  category: "Category",
  business: "Business",
  owner: "Owner",
  address: "Address",
  location: "Map",
  hours: "Hours",
  gallery: "Gallery",
  documents: "Documents",
  plan: "Plan",
  review: "Review",
};

/** Build the ordered step list for a given vertical. */
export function stepsFor(v: Vertical | null): StepKey[] {
  if (!v) return ["category"];
  const cfg = getVerticalConfig(v);
  return STEP_KEYS.filter((k) => k !== "hours" || cfg.hasHours);
}

export const DAYS = [
  { key: "mon", label: "Mon" },
  { key: "tue", label: "Tue" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "Sat" },
  { key: "sun", label: "Sun" },
] as const;

export type DayKey = (typeof DAYS)[number]["key"];

export const MAX_GALLERY = 8;
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_DOC_BYTES = 5 * 1024 * 1024;
export const DOC_MIME = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** Default city for now — expand when going multi-city. */
export const DEFAULT_CITY = "raipur";
export const RAIPUR_CENTER = { lat: 21.2514, lng: 81.6296 };