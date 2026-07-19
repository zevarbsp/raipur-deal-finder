import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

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

export type GuideMerchant = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  cover_image_url: string | null;
  logo_url: string | null;
  rating_avg: number;
  rating_count: number;
  is_verified: boolean;
  city: string;
  phone_e164: string | null;
  whatsapp_e164: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  category: { slug: string; name: string } | null;
  area: { slug: string; name: string } | null;
  distance_km?: number | null;
  reason?: string | null;
  badge?: string | null;
};

export type GuideSection = {
  id: string;
  icon: string;
  title: string;
  merchants: GuideMerchant[];
};

export type GuideReply = {
  kind: "results" | "empty" | "offtopic" | "error";
  message: string;
  merchants: GuideMerchant[];
  sections?: GuideSection[];
  mode?: Mode;
  places?: GuidePlace[];
  followup?: string;
  chips?: { icon?: string; label: string; query: string }[];
  resolvedQuery?: string;
};

export type GuidePlace = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string | null;
  address: string | null;
  distance_km: number | null;
  google_maps_url: string | null;
  lat: number | null;
  lng: number | null;
  best_time_to_visit: string | null;
  opening_hours: string | null;
  entry_fee: string | null;
  parking_available: boolean;
  family_friendly: boolean;
  couple_friendly: boolean;
  kids_friendly: boolean;
  images: string[];
  tags: string[];
  nearby_restaurants: string[];
  nearby_hotels: string[];
  nearby_petrol_pump: string[];
  nearby_atm: string[];
  rating_avg: number;
};

// Domain keywords that keep the assistant scoped to Raipur / local commerce.
const TOPIC_KEYWORDS = [
  "raipur","chhattisgarh","shop","store","market","business","service","near","nearby",
  "restaurant","cafe","food","dinner","lunch","breakfast","hotel","resort","stay",
  "doctor","clinic","hospital","dentist","pharmacy","medical","health","gym","fitness",
  "salon","spa","beauty","parlour","jewellery","jeweller","gold","silver","boutique",
  "school","college","coaching","tuition","class","academy",
  "property","flat","apartment","house","plot","pg","rent","rental","lease","buy","sell",
  "job","hiring","vacancy","career","internship","work",
  "event","wedding","planner","decorator","photographer","caterer","dj",
  "offer","deal","discount","coupon","sale",
  "repair","electrician","plumber","ac","fridge","washing","carpenter","cleaning",
  "grocery","kirana","vegetable","bakery","sweet","mithai",
  "car","bike","garage","mechanic","tyre","service centre","showroom",
  "mall","area","colony","road","nagar","chowk","tikrapara","pandri","telibandha",
  "shankar","civil lines","katora","samta","kachna","fafadih",
  // places / travel
  "visit","tourist","tourism","place","places","trip","weekend","outing","picnic","spot",
  "waterfall","temple","hill","nature","adventure","kids","family","couple","romantic",
  "sightseeing","destination","travel","getaway","monsoon","dam","lake","zoo","park",
  "museum","heritage","historical","safari","wildlife","camping","fort","monastery",
  "sirpur","barnawapara","gangrel","jatmai","ghatarani","chitrakote","mainpat","rajim",
  "nandan","purkhouti","vivekananda","budha talab","kanger","tirathgarh","bastar",
];

// Words that strongly signal the user wants places/destinations, not businesses.
const PLACE_KEYWORDS = [
  "visit","tourist","tourism","place","places","trip","weekend","outing","picnic","spot",
  "waterfall","temple","hill","nature","adventure","kids","family","couple","romantic",
  "sightseeing","destination","travel","getaway","monsoon","dam","lake","zoo","park",
  "museum","heritage","historical","safari","wildlife","camping","fort","monastery",
  "one day","one-day","weekend trip","day trip","near raipur","around raipur",
  "sirpur","barnawapara","gangrel","jatmai","ghatarani","chitrakote","mainpat","rajim",
  "nandan","purkhouti","vivekananda","budha talab","kanger","tirathgarh",
];

// Short pronoun / follow-up phrases that should reuse the previous topic.
const FOLLOWUP_PATTERNS = [
  /^(show |give |get |find |list |any )?(me )?(some |a few |few |more|another|any other|other options?|others?|else|next)$/i,
  /^(more|else|others?)$/i,
  /^(and|or) ?\??$/i,
];

// Alias map: casual/hindi/food words -> a stronger search phrase.
const INTENT_ALIASES: { match: RegExp; expand: string; kind?: "food" | "shopping" | "travel" | "service" | "occasion" }[] = [
  // Food
  { match: /\b(samosa|jalebi|kachori|poha|chaat|golgappa|paani puri|pani puri|momos?|thali|dosa|idli|paratha|biryani|snacks?|street food)\b/i, expand: "restaurants and street food", kind: "food" },
  { match: /\b(pizza|burger|pasta|sandwich|fast food)\b/i, expand: "restaurants for fast food", kind: "food" },
  { match: /\b(coffee|cafe|chai|tea)\b/i, expand: "cafes and tea places", kind: "food" },
  { match: /\b(cake|bakery|pastry|dessert|ice ?cream)\b/i, expand: "bakery and cake shops", kind: "food" },
  // Services
  { match: /\b(ac repair|electrician|plumber|carpenter|mechanic|painter|cleaning)\b/i, expand: "home service providers", kind: "service" },
  { match: /\b(salon|parlour|parlor|spa|makeup|haircut|beauty)\b/i, expand: "salons and spas", kind: "service" },
  { match: /\b(gym|fitness|yoga|zumba)\b/i, expand: "gyms and fitness centres", kind: "service" },
  // Shopping
  { match: /\b(jewell?ery|gold|silver|diamond|ring)\b/i, expand: "jewellery shops", kind: "shopping" },
  { match: /\b(clothes|clothing|kurta|saree|shirt|dress|boutique|fashion)\b/i, expand: "clothing and boutique stores", kind: "shopping" },
  { match: /\b(mobile|phone|laptop|electronics|tv|appliance)\b/i, expand: "electronics stores", kind: "shopping" },
  { match: /\b(gift|flower|bouquet)\b/i, expand: "gift and flower shops", kind: "shopping" },
  // Health
  { match: /\b(doctor|clinic|hospital|dentist|pharmacy|medical|physio)\b/i, expand: "doctors and clinics", kind: "service" },
  // Stay
  { match: /\b(hotel|resort|stay|lodge|guest house)\b/i, expand: "hotels and resorts", kind: "travel" },
  // Occasion
  { match: /\b(birthday|bday)\b/i, expand: "birthday plan", kind: "occasion" },
  { match: /\b(anniversary)\b/i, expand: "anniversary plan", kind: "occasion" },
  { match: /\b(date|girlfriend|boyfriend|romantic|proposal)\b/i, expand: "romantic date plan", kind: "occasion" },
  { match: /\b(wedding|marriage|shaadi)\b/i, expand: "wedding shopping and services", kind: "occasion" },
  { match: /\b(baby shower|godh ?bharai)\b/i, expand: "baby shower plan", kind: "occasion" },
];

function classifyIntent(q: string) {
  for (const a of INTENT_ALIASES) {
    if (a.match.test(q)) return { expanded: a.expand, kind: a.kind ?? "generic" };
  }
  return { expanded: q, kind: "generic" as const };
}

// ============================================================
// SMART CONTEXT-AWARE RECOMMENDATION ENGINE
// ============================================================
// Every user query is mapped to exactly one Mode. Each Mode has a strict
// category whitelist so we NEVER show unrelated businesses. Wedding Mode is
// special: it returns grouped sections (Bridal, Jewellery, Beauty, etc.).

export type Mode =
  | "wedding"
  | "food"
  | "healthcare"
  | "fitness"
  | "property"
  | "service"
  | "travel"
  | "shopping"
  | "generic";

type SectionSpec = {
  id: string;
  icon: string;
  title: string;
  categorySlugs?: string[];
  keywords?: string[]; // matched against merchant name/tagline/description
  limit?: number;
};

type ModeSpec = {
  mode: Mode;
  // Strict category whitelist (slugs). Merchants outside this set are hidden.
  allowCategorySlugs?: string[];
  // Extra keyword matches on merchant name/tagline for narrow modes.
  allowKeywords?: string[];
  // If set, results are grouped into these sections instead of a flat list.
  sections?: SectionSpec[];
  // Contextual related-category chips
  chips?: { icon?: string; label: string; query: string }[];
};

// Wedding = build a complete Wedding Experience across many categories.
const WEDDING_MODE: ModeSpec = {
  mode: "wedding",
  sections: [
    { id: "bridal", icon: "👗", title: "Bridal Wear",
      categorySlugs: ["clothing", "fashion"],
      keywords: ["bridal", "boutique", "lehenga", "saree", "designer", "wedding wear"] },
    { id: "groom", icon: "🤵", title: "Groom Collection",
      keywords: ["sherwani", "suit", "tailor", "groom", "men's wear", "mens wear"] },
    { id: "jewellery", icon: "💍", title: "Jewellery",
      categorySlugs: ["jewellery"] },
    { id: "beauty", icon: "💄", title: "Beauty & Makeup",
      categorySlugs: ["salons", "beauty", "spas", "salon-at-home"],
      keywords: ["makeup", "bridal makeup", "hair"] },
    { id: "mehendi", icon: "🌸", title: "Mehendi Artists",
      keywords: ["mehendi", "mehandi", "henna"] },
    { id: "photography", icon: "📸", title: "Photography",
      categorySlugs: ["photography"],
      keywords: ["photographer", "videographer", "drone"] },
    { id: "venue", icon: "🏛️", title: "Wedding Venues",
      categorySlugs: ["hotels"],
      keywords: ["banquet", "garden", "marriage", "lawn", "resort", "hall"] },
    { id: "decoration", icon: "🎊", title: "Decoration",
      categorySlugs: ["event-planning", "party-supplies"],
      keywords: ["decorator", "flower", "lighting", "decoration"] },
    { id: "catering", icon: "🍽", title: "Catering",
      keywords: ["caterer", "catering"] },
    { id: "cakes", icon: "🎂", title: "Cakes",
      categorySlugs: ["sweets", "desserts"],
      keywords: ["cake", "bakery", "pastry"] },
    { id: "gifts", icon: "🎁", title: "Gifts",
      keywords: ["gift"] },
    { id: "invitations", icon: "💌", title: "Invitation Cards",
      keywords: ["printing", "invitation", "wedding card"] },
    { id: "transport", icon: "🚗", title: "Transportation",
      keywords: ["car rental", "taxi", "cab", "wedding car"] },
  ],
  chips: [
    { icon: "💍", label: "Jewellery", query: "wedding jewellery" },
    { icon: "💄", label: "Makeup", query: "bridal makeup artist" },
    { icon: "📸", label: "Photographer", query: "wedding photographer" },
    { icon: "🏛️", label: "Venue", query: "banquet hall" },
  ],
};

const MODE_TABLE: Record<Exclude<Mode, "wedding" | "generic">, ModeSpec> = {
  food: {
    mode: "food",
    allowCategorySlugs: [
      "restaurants", "cafes", "fast-food", "chinese", "north-indian",
      "south-indian", "multicuisine", "sweets", "desserts", "bars-pubs",
    ],
    chips: [
      { icon: "🍕", label: "Fast Food", query: "fast food" },
      { icon: "☕", label: "Cafes", query: "cafes" },
      { icon: "🍰", label: "Desserts", query: "desserts" },
      { icon: "🅿️", label: "With Parking", query: "restaurants with parking" },
    ],
  },
  healthcare: {
    mode: "healthcare",
    allowCategorySlugs: ["hospitals", "clinics", "dentists", "pharmacies", "opticians"],
    chips: [
      { icon: "🏥", label: "Hospitals", query: "hospitals" },
      { icon: "💊", label: "Pharmacies", query: "pharmacies" },
      { icon: "🦷", label: "Dentists", query: "dentists" },
      { icon: "📍", label: "Nearby", query: "clinics near me" },
    ],
  },
  fitness: {
    mode: "fitness",
    allowCategorySlugs: ["gyms", "spas"],
    allowKeywords: ["yoga", "zumba", "fitness", "crossfit"],
    chips: [
      { icon: "💪", label: "Gyms", query: "gyms" },
      { icon: "🧘", label: "Yoga", query: "yoga classes" },
      { icon: "💆", label: "Spa", query: "spa" },
    ],
  },
  property: {
    mode: "property",
    allowCategorySlugs: ["plots", "rent", "buy", "commercial", "pg-hostels", "packers-movers"],
    allowKeywords: ["builder", "property", "real estate", "apartment", "flat"],
    chips: [
      { icon: "🏠", label: "For Rent", query: "flats for rent" },
      { icon: "🏢", label: "For Sale", query: "apartments for sale" },
      { icon: "🛏", label: "PG", query: "PG accommodation" },
      { icon: "📦", label: "Movers", query: "packers and movers" },
    ],
  },
  service: {
    mode: "service",
    allowCategorySlugs: [
      "home-services", "cleaning", "appliance-repair", "car-service",
      "salons", "salon-at-home", "spas", "packers-movers",
    ],
    allowKeywords: ["electrician", "plumber", "ac repair", "carpenter", "painter"],
    chips: [
      { icon: "🧽", label: "Cleaning", query: "cleaning services" },
      { icon: "🔧", label: "Repair", query: "appliance repair" },
      { icon: "⚡", label: "Electrician", query: "electrician" },
      { icon: "🚗", label: "Car Service", query: "car service" },
    ],
  },
  travel: {
    mode: "travel",
    allowCategorySlugs: ["hotels"],
    chips: [
      { icon: "🏨", label: "Hotels", query: "hotels" },
      { icon: "🏝", label: "Resorts", query: "resorts" },
      { icon: "🗺", label: "Plan Trip", query: "__plan_trip__" },
    ],
  },
  shopping: {
    mode: "shopping",
    allowCategorySlugs: [
      "shopping", "malls", "clothing", "fashion", "footwear",
      "jewellery", "electronics", "electronics-store", "mobile-shops",
      "furniture-stores", "furniture", "home-kitchen", "books", "bookstores",
      "kids", "grocery-stores", "grocery",
    ],
    chips: [
      { icon: "🛍", label: "Malls", query: "shopping malls" },
      { icon: "👗", label: "Fashion", query: "clothing stores" },
      { icon: "📱", label: "Electronics", query: "mobile shops" },
      { icon: "🎁", label: "Gifts", query: "gift shops" },
    ],
  },
};

// Wedding first — must beat generic occasion aliases.
const WEDDING_PATTERNS = [
  /\b(wedding|marriage|shaadi|shadi|bridal|meri shaadi|meri shadi|bride|groom|engagement|reception|barat|baraat|sangeet|haldi)\b/i,
  /\bshaadi ki (shopping|planning)\b/i,
];

const FOOD_PATTERNS = [
  /\b(food|restaurant|cafe|coffee|tea|chai|pizza|burger|samosa|momos?|thali|biryani|dosa|idli|snack|breakfast|lunch|dinner|bakery|cake|dessert|ice ?cream|street food|khana|chaat|paratha|sweets?|mithai)\b/i,
];

const HEALTHCARE_PATTERNS = [
  /\b(doctor|hospital|clinic|dentist|dental|pharmacy|medical|medicine|physio|optician|eye|lab|diagnostic|health|checkup|check-up|x-?ray|scan|surgery)\b/i,
];

const FITNESS_PATTERNS = [/\b(gym|fitness|yoga|zumba|workout|crossfit|trainer)\b/i];

const PROPERTY_PATTERNS = [
  /\b(property|flat|apartment|house|plot|land|pg|hostel|rent|rental|lease|real estate|builder|broker|makan|ghar)\b/i,
];

const SERVICE_PATTERNS = [
  /\b(electrician|plumber|carpenter|painter|ac repair|fridge repair|washing machine|appliance|cleaning|packers|movers|car repair|garage|mechanic|salon|parlour|parlor|spa|haircut|beauty)\b/i,
];

const TRAVEL_PATTERNS = [
  /\b(hotel|resort|stay|lodge|guest house|dharamshala|weekend|trip|tour|travel|vacation|getaway)\b/i,
];

const SHOPPING_PATTERNS = [
  /\b(shopping|shop|store|mall|clothes|clothing|dress|kurta|saree|shirt|jewell?ery|gold|silver|mobile|laptop|electronics|furniture|book|toy|footwear|shoe|grocery)\b/i,
];

function detectMode(q: string): Mode {
  const s = q.trim();
  if (WEDDING_PATTERNS.some((r) => r.test(s))) return "wedding";
  if (HEALTHCARE_PATTERNS.some((r) => r.test(s))) return "healthcare";
  if (FITNESS_PATTERNS.some((r) => r.test(s))) return "fitness";
  if (FOOD_PATTERNS.some((r) => r.test(s))) return "food";
  if (TRAVEL_PATTERNS.some((r) => r.test(s))) return "travel";
  if (PROPERTY_PATTERNS.some((r) => r.test(s))) return "property";
  if (SERVICE_PATTERNS.some((r) => r.test(s))) return "service";
  if (SHOPPING_PATTERNS.some((r) => r.test(s))) return "shopping";
  return "generic";
}

function badgeFor(m: GuideMerchant, distanceKm: number | null): string {
  const rating = Number(m.rating_avg) || 0;
  if (m.is_verified && rating >= 4.5) return "🏆 Best Choice";
  if (rating >= 4.6 && m.rating_count >= 10) return "⭐ Highest Rated";
  if (m.rating_count >= 50) return "🔥 Trending";
  if (distanceKm != null && distanceKm <= 3) return "🚶 Nearby";
  if (m.is_verified) return "✅ Verified";
  if (rating >= 4.2) return "❤️ Locals' Favourite";
  return "🕒 Open Now";
}

// Fetch a section's merchants with strict category+keyword filter.
async function fetchSectionMerchants(
  spec: SectionSpec,
  categoryIdBySlug: Map<string, string>,
  limit = 3,
): Promise<GuideMerchant[]> {
  const supabase = publicClient();
  const catIds = (spec.categorySlugs ?? [])
    .map((s) => categoryIdBySlug.get(s))
    .filter((v): v is string => !!v);

  // Build OR clauses for keyword matches on name/tagline/description
  const kwOr = (spec.keywords ?? [])
    .flatMap((kw) => {
      const like = `%${escapeLike(kw)}%`;
      return [`name.ilike.${like}`, `tagline.ilike.${like}`, `description.ilike.${like}`];
    })
    .join(",");

  let query = supabase
    .from("merchants")
    .select(
      "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, phone_e164, whatsapp_e164, address, lat, lng, category:categories(slug, name), area:areas(slug, name)",
    )
    .eq("status", "approved")
    .eq("is_published", true)
    .is("deleted_at", null);

  // Neither category nor keyword → nothing to search
  if (catIds.length === 0 && !kwOr) return [];

  if (catIds.length > 0 && kwOr) {
    // Match if category is in the whitelist OR any keyword matches.
    // Use two round-trips and merge (Supabase .or() can't easily mix .in with .or).
    const [catRes, kwRes] = await Promise.all([
      supabase
        .from("merchants")
        .select(
          "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, phone_e164, whatsapp_e164, address, lat, lng, category:categories(slug, name), area:areas(slug, name)",
        )
        .eq("status", "approved").eq("is_published", true).is("deleted_at", null)
        .in("category_id", catIds)
        .order("is_verified", { ascending: false })
        .order("rating_avg", { ascending: false })
        .limit(limit * 2),
      supabase
        .from("merchants")
        .select(
          "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, phone_e164, whatsapp_e164, address, lat, lng, category:categories(slug, name), area:areas(slug, name)",
        )
        .eq("status", "approved").eq("is_published", true).is("deleted_at", null)
        .or(kwOr)
        .order("is_verified", { ascending: false })
        .order("rating_avg", { ascending: false })
        .limit(limit * 2),
    ]);
    const merged = new Map<string, GuideMerchant>();
    for (const r of (catRes.data ?? []) as unknown as GuideMerchant[]) merged.set(r.id, r);
    for (const r of (kwRes.data ?? []) as unknown as GuideMerchant[])
      if (!merged.has(r.id)) merged.set(r.id, r);
    return [...merged.values()].slice(0, limit);
  }

  if (catIds.length > 0) query = query.in("category_id", catIds);
  else if (kwOr) query = query.or(kwOr);

  const { data, error } = await query
    .order("is_verified", { ascending: false })
    .order("rating_avg", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as unknown as GuideMerchant[];
}

async function loadCategoryIndex(): Promise<Map<string, string>> {
  const supabase = publicClient();
  const { data } = await supabase.from("categories").select("id, slug");
  const map = new Map<string, string>();
  for (const c of data ?? []) map.set(c.slug, c.id);
  return map;
}

// Constrained search for simple modes (food, healthcare, etc.).
// Returns merchants ONLY from the mode's allowed categories.
async function searchWithinMode(
  spec: ModeSpec,
  q: string,
  categoryIdBySlug: Map<string, string>,
  limit = 6,
): Promise<GuideMerchant[]> {
  const supabase = publicClient();
  const catIds = (spec.allowCategorySlugs ?? [])
    .map((s) => categoryIdBySlug.get(s))
    .filter((v): v is string => !!v);

  const term = q.trim();
  const like = term ? `%${escapeLike(term)}%` : "";

  // Base: strict category filter
  let query = supabase
    .from("merchants")
    .select(
      "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, phone_e164, whatsapp_e164, address, lat, lng, category:categories(slug, name), area:areas(slug, name)",
    )
    .eq("status", "approved").eq("is_published", true).is("deleted_at", null);
  if (catIds.length > 0) query = query.in("category_id", catIds);

  if (like) {
    query = query.or(
      [`name.ilike.${like}`, `tagline.ilike.${like}`, `description.ilike.${like}`, `address.ilike.${like}`].join(","),
    );
  }

  const { data } = await query
    .order("is_verified", { ascending: false })
    .order("rating_avg", { ascending: false })
    .limit(limit);

  const rows = (data ?? []) as unknown as GuideMerchant[];
  if (rows.length > 0) return rows;

  // Fallback: same mode categories WITHOUT the search term (closest matching category).
  if (catIds.length > 0) {
    const { data: d2 } = await supabase
      .from("merchants")
      .select(
        "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, phone_e164, whatsapp_e164, address, lat, lng, category:categories(slug, name), area:areas(slug, name)",
      )
      .eq("status", "approved").eq("is_published", true).is("deleted_at", null)
      .in("category_id", catIds)
      .order("is_verified", { ascending: false })
      .order("rating_avg", { ascending: false })
      .limit(limit);
    return (d2 ?? []) as unknown as GuideMerchant[];
  }
  return [];
}

function isFollowup(q: string): boolean {
  const t = q.trim();
  if (t.length > 20) return false;
  return FOLLOWUP_PATTERNS.some((p) => p.test(t));
}

function wantsPlaces(q: string): boolean {
  const s = q.toLowerCase();
  return PLACE_KEYWORDS.some((k) => s.includes(k));
}

function isOnTopic(q: string): boolean {
  const s = q.toLowerCase();
  return TOPIC_KEYWORDS.some((k) => s.includes(k));
}

// Common spelling / hinglish variants -> canonical english term (helps DB search).
const SPELLING_MAP: Record<string, string> = {
  samosha: "samosa", samose: "samosa", samosey: "samosa",
  chaiii: "chai", chaii: "chai", chay: "chai",
  cofee: "coffee", coffe: "coffee", kaffee: "coffee",
  restorent: "restaurant", restrant: "restaurant", restro: "restaurant", resturant: "restaurant",
  hotal: "hotel", hotell: "hotel",
  jwellery: "jewellery", jwelery: "jewellery", jewelery: "jewellery",
  saloon: "salon", saloons: "salons",
  medcine: "medicine", medicin: "medicine",
  farmacy: "pharmacy", pharmasy: "pharmacy",
  jymm: "gym", gymm: "gym",
  peatrol: "petrol", petroll: "petrol",
  chahiye: "", chaahiye: "", chahiyee: "",
  khana: "", khaana: "", peena: "", ghumna: "", jana: "",
  hai: "", he: "", ka: "", ki: "", ko: "", mai: "", mein: "", me: "",
};
function normalizeQuery(q: string): string {
  const cleaned = q
    .toLowerCase()
    .split(/\s+/)
    .map((w) => {
      const bare = w.replace(/[^a-z0-9]/g, "");
      if (bare in SPELLING_MAP) return SPELLING_MAP[bare];
      return bare;
    })
    .filter(Boolean)
    .join(" ")
    .trim();
  return cleaned || q.trim();
}

// Detect the user's language style so the AI can reply in kind.
function detectLanguage(q: string): "hindi" | "hinglish" | "english" {
  const hasDevanagari = /[\u0900-\u097F]/.test(q);
  if (hasDevanagari) return "hindi";
  const hindiWords = /\b(hai|hain|kya|kaise|kaisa|kaha|kahan|kahaan|chahiye|mujhe|mera|meri|batao|bataye|dikhao|karna|karne|jana|jaane|khana|khaana|peena|ghumna|acha|accha|badhiya|sasta|mahenga|nazdik|paas|shaadi|shadi|ghar)\b/i;
  return hindiWords.test(q) ? "hinglish" : "english";
}

// Only refuse if the user explicitly names another city. Otherwise assume Raipur.
const OTHER_CITIES = [
  "mumbai","delhi","new delhi","bangalore","bengaluru","hyderabad","chennai","kolkata",
  "pune","ahmedabad","jaipur","lucknow","kanpur","nagpur","indore","bhopal","patna",
  "surat","vadodara","gurgaon","gurugram","noida","goa","kochi","cochin","thiruvananthapuram",
  "bhubaneswar","ranchi","guwahati","chandigarh","amritsar","ludhiana","varanasi","agra",
  "bilaspur","durg","bhilai","jagdalpur","korba","rajnandgaon","ambikapur",
];
function mentionsOtherCity(q: string): boolean {
  const s = ` ${q.toLowerCase()} `;
  return OTHER_CITIES.some((c) => s.includes(` ${c} `) || s.includes(` in ${c}`));
}

function escapeLike(q: string) {
  return q.replace(/[%_,]/g, (m) => `\\${m}`);
}

function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

function reasonFor(
  m: GuideMerchant,
  q: string,
  distanceKm: number | null,
): string {
  const bits: string[] = [];
  if (distanceKm != null && distanceKm <= 3) bits.push("very close to you");
  else if (distanceKm != null && distanceKm <= 8) bits.push("nearby");
  if (m.is_verified) bits.push("verified by Raipur Deal");
  if (m.rating_count >= 20 && Number(m.rating_avg) >= 4.3)
    bits.push(`loved by locals (${Number(m.rating_avg).toFixed(1)}★)`);
  else if (Number(m.rating_avg) >= 4.5) bits.push("top rated");
  if (bits.length === 0) {
    const cat = m.category?.name ?? "local pick";
    return `Popular ${cat.toLowerCase()} in ${m.area?.name ?? m.city} for "${q}".`;
  }
  const s = bits.slice(0, 2).join(" · ");
  return s.charAt(0).toUpperCase() + s.slice(1) + ".";
}

function friendlyIntro(q: string, n: number, kind: string): string {
  const s = n > 1 ? "s" : "";
  const foodLines = [
    `If you're craving ${q}, here ${n>1?"are":"is"} ${n} spot${s} locals actually love.`,
    `Nice, ${q} it is! ${n} good pick${s} below — pick whatever's closest.`,
  ];
  const occLines = [
    `Here's a little something to make it special — ${n} idea${s} to start with.`,
    `Sounds fun! Try these ${n} option${s} — I can plan the full evening next.`,
  ];
  const travLines = [
    `Some good ${q} options coming up — check timings before you head out.`,
    `Alright, here ${n>1?"are":"is"} ${n} ${q} option${s} worth a look.`,
  ];
  const shopLines = [
    `For ${q}, these ${n} shop${s} usually deliver good quality.`,
    `Here ${n>1?"are":"is"} ${n} well-known place${s} for ${q}.`,
  ];
  const generic = [
    `Here ${n>1?"are":"is"} ${n} option${s} for "${q}" — take a look.`,
    `Try these ${n} option${s} for "${q}", tell me if you want something more specific.`,
  ];
  const pool =
    kind === "food" ? foodLines
    : kind === "occasion" ? occLines
    : kind === "travel" ? travLines
    : kind === "shopping" ? shopLines
    : generic;
  return pool[Math.floor(Math.random() * pool.length)];
}

function contextualChips(kind: string): { icon?: string; label: string; query: string }[] {
  if (kind === "food")
    return [
      { icon: "🍕", label: "Fast food", query: "fast food" },
      { icon: "☕", label: "Cafes", query: "cafes in Raipur" },
      { icon: "🍰", label: "Bakery", query: "bakery" },
      { icon: "🔥", label: "Show more", query: "more" },
    ];
  if (kind === "travel")
    return [
      { icon: "🏨", label: "Hotels", query: "hotels in Raipur" },
      { icon: "🍽", label: "Restaurants nearby", query: "restaurants nearby" },
      { icon: "🗺", label: "Plan a trip", query: "__plan_trip__" },
    ];
  if (kind === "occasion")
    return [
      { icon: "🎂", label: "Cake shops", query: "cake shops" },
      { icon: "🌹", label: "Flowers", query: "flower shops" },
      { icon: "🍽", label: "Restaurants", query: "restaurants" },
      { icon: "🎁", label: "Gifts", query: "gift shops" },
    ];
  if (kind === "shopping")
    return [
      { icon: "🛍", label: "Malls", query: "shopping malls Raipur" },
      { icon: "🎉", label: "Offers", query: "today's offers" },
      { icon: "📍", label: "Nearby", query: "shops near me" },
    ];
  return [
    { icon: "📍", label: "Nearby", query: "near me" },
    { icon: "🔥", label: "Trending", query: "trending in Raipur" },
    { icon: "🎲", label: "Surprise me", query: "surprise me" },
  ];
}

function surpriseFollowup(kind: string): string {
  if (kind === "food") return "Want budget-friendly or something more premium?";
  if (kind === "travel") return "Want me to add nearby hotels or a food stop?";
  if (kind === "occasion") return "Want me to plan the full evening?";
  if (kind === "shopping") return "Should I filter by area or budget?";
  return "Want something more specific — area, budget, or timing?";
}

const PLACE_COLS =
  "id, slug, name, category, description, address, distance_km, google_maps_url, lat, lng, best_time_to_visit, opening_hours, entry_fee, parking_available, family_friendly, couple_friendly, kids_friendly, images, tags, nearby_restaurants, nearby_hotels, nearby_petrol_pump, nearby_atm, rating_avg";

async function searchPlaces(q: string): Promise<GuidePlace[]> {
  const supabase = publicClient();
  const like = `%${escapeLike(q.trim())}%`;
  const { data, error } = await supabase
    .from("places")
    .select(PLACE_COLS)
    .or(
      [
        `name.ilike.${like}`,
        `description.ilike.${like}`,
        `category.ilike.${like}`,
        `address.ilike.${like}`,
      ].join(","),
    )
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("distance_km", { ascending: true })
    .limit(6);
  if (error || !data) return [];
  return data as unknown as GuidePlace[];
}

async function topPlaces(): Promise<GuidePlace[]> {
  const supabase = publicClient();
  const { data, error } = await supabase
    .from("places")
    .select(PLACE_COLS)
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("distance_km", { ascending: true })
    .limit(6);
  if (error || !data) return [];
  return data as unknown as GuidePlace[];
}

async function searchMerchants(q: string): Promise<GuideMerchant[]> {
  const supabase = publicClient();
  const term = escapeLike(q.trim());
  if (!term) return [];
  const like = `%${term}%`;
  const { data, error } = await supabase
    .from("merchants")
    .select(
      "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, phone_e164, whatsapp_e164, address, lat, lng, category:categories(slug, name), area:areas(slug, name)",
    )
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
    .limit(12);
  if (error) return [];
  return (data ?? []) as unknown as GuideMerchant[];
}

async function searchByCategoryName(q: string): Promise<GuideMerchant[]> {
  const supabase = publicClient();
  const like = `%${escapeLike(q.trim())}%`;
  const { data: cats } = await supabase
    .from("categories")
    .select("id")
    .ilike("name", like)
    .limit(5);
  if (!cats || cats.length === 0) return [];
  const ids = cats.map((c) => c.id);
  const { data, error } = await supabase
    .from("merchants")
    .select(
      "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, phone_e164, whatsapp_e164, address, lat, lng, category:categories(slug, name), area:areas(slug, name)",
    )
    .in("category_id", ids)
    .eq("status", "approved")
    .eq("is_published", true)
    .is("deleted_at", null)
    .order("is_verified", { ascending: false })
    .order("rating_avg", { ascending: false })
    .limit(12);
  if (error) return [];
  return (data ?? []) as unknown as GuideMerchant[];
}

async function popularMerchants(kind: string): Promise<GuideMerchant[]> {
  const supabase = publicClient();
  // Bias fallback to the user's intent kind when possible.
  const kindTerms: Record<string, string> = {
    food: "restaurant",
    shopping: "shop",
    travel: "hotel",
    service: "service",
    occasion: "restaurant",
    generic: "",
  };
  const term = kindTerms[kind] ?? "";
  let query = supabase
    .from("merchants")
    .select(
      "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, phone_e164, whatsapp_e164, address, lat, lng, category:categories(slug, name), area:areas(slug, name)",
    )
    .eq("status", "approved")
    .eq("is_published", true)
    .is("deleted_at", null);
  if (term) {
    const like = `%${term}%`;
    query = query.or(
      [`name.ilike.${like}`, `tagline.ilike.${like}`, `description.ilike.${like}`].join(","),
    );
  }
  const { data, error } = await query
    .order("is_verified", { ascending: false })
    .order("rating_avg", { ascending: false })
    .limit(12);
  if (error) return [];
  return (data ?? []) as unknown as GuideMerchant[];
}

/**
 * Raipur Guide server function.
 * Database-first for cards; AI writes the natural conversational reply
 * in the user's own language style (English / Hindi / Hinglish).
 */
const SYSTEM_PROMPT = `You are Raipur Guide, the official AI concierge of Raipur Deal. You are a warm, friendly local friend from Raipur, Chhattisgarh — never a generic bot.

CORE RULES
- Default city is Raipur. If the user doesn't mention a city, always assume Raipur. Never ask "Which city?".
- Only refuse if the user explicitly mentions another city (Delhi, Mumbai, Indore, etc.) — then politely say Raipur Guide currently covers Raipur only.
- Never say "I'm Raipur Guide", "I specialize", "I can help you with", "verified", "database", or introduce yourself. Just talk like a friend.
- Never invent business names, phone numbers or addresses. Only refer to the listings passed to you as context.
- Never repeat the same greeting, opener or CTA twice. Every reply must feel fresh.

LANGUAGE
- Reply in the SAME language style as the user: English → English, Hindi → Hindi, Hinglish → Hinglish, mixed → mixed.
- Accept spelling mistakes and casual words (samosha, cofee, hotal, jwellery, etc.) without correcting the user.

STYLE
- Keep it short: 1-2 short sentences, max ~35 words.
- Sound human and warm — a tiny emoji is fine (😋 ☕ 🍕 ❤️ 👨‍👩‍👧 🛍 🌆) but never more than one.
- If listings are provided, briefly say WHY they're worth trying (nearby, top rated, famous, budget-friendly, family favourite, trending, open now) — do not list names, the UI shows cards below.
- If no listings were found, gently say you couldn't find an exact match and suggest a nearby category or area to explore — stay warm, don't apologise repeatedly.
- End with ONE useful follow-up question only when it genuinely helps (budget, area, family or solo, timing). Skip it if the message already flows.

OCCASIONS
- For birthday, anniversary, date, wedding, baby shower etc., think like a friend planning the moment — mention the vibe (cake + flowers, romantic cafe + sunset, etc.) in one line. The UI will show the specific shops.

Never break these rules.`;

async function composeAiReply(opts: {
  q: string;
  lang: "hindi" | "hinglish" | "english";
  history: { role: "user" | "assistant"; text: string }[];
  merchants: GuideMerchant[];
  places: GuidePlace[];
  intentKind: string;
  noResults?: boolean;
}): Promise<string | null> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) return null;
  const summary = opts.noResults
    ? "No listings found in the database."
    : [
        opts.merchants.length
          ? `Merchants: ${opts.merchants
              .map(
                (m) =>
                  `${m.name} (${m.category?.name ?? "shop"}${
                    m.area?.name ? `, ${m.area.name}` : ""
                  }${m.distance_km != null ? `, ${m.distance_km}km` : ""}${
                    m.rating_avg ? `, ${Number(m.rating_avg).toFixed(1)}★` : ""
                  })`,
              )
              .join("; ")}`
          : "",
        opts.places.length
          ? `Places: ${opts.places
              .map((p) => `${p.name} (${p.category}${p.distance_km ? `, ${p.distance_km}km` : ""})`)
              .join("; ")}`
          : "",
      ]
        .filter(Boolean)
        .join(" | ");

  const contextLine = `USER LANGUAGE: ${opts.lang}. INTENT: ${opts.intentKind}. RESULTS: ${summary}`;

  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...opts.history.slice(-6).map((h) => ({ role: h.role, content: h.text })),
          { role: "system", content: contextLine },
          { role: "user", content: opts.q },
        ],
        max_tokens: 140,
        temperature: 0.7,
      }),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const reply = j.choices?.[0]?.message?.content?.trim();
    return reply || null;
  } catch {
    return null;
  }
}

export const askRaipurGuide = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        q: z.string().trim().min(1).max(200),
        lat: z.number().gte(-90).lte(90).optional(),
        lng: z.number().gte(-180).lte(180).optional(),
        history: z
          .array(
            z.object({
              role: z.enum(["user", "assistant"]),
              text: z.string().max(400),
            }),
          )
          .max(10)
          .optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<GuideReply> => {
    let q = data.q;
    const history = data.history ?? [];
    const lang = detectLanguage(q);

    // Resolve follow-ups like "more", "give me", "show more" to previous topic.
    if (isFollowup(q)) {
      const lastUser = [...history].reverse().find((h) => h.role === "user" && !isFollowup(h.text));
      if (lastUser) q = lastUser.text;
    }

    // "Surprise me" -> random topic
    if (/surprise\s*me/i.test(q)) {
      const pool = ["hidden gems in Raipur", "trending cafes", "weekend trip near Raipur", "best street food"];
      q = pool[Math.floor(Math.random() * pool.length)];
    }

    // Normalize spellings/hinglish filler for the DB search (keep original q for AI).
    const normalized = normalizeQuery(q);
    const intent = classifyIntent(normalized || q);
    const searchTerm = intent.expanded;

    const userLoc =
      typeof data.lat === "number" && typeof data.lng === "number"
        ? { lat: data.lat, lng: data.lng }
        : null;

    function enrich(list: GuideMerchant[]): GuideMerchant[] {
      const scored = list.map((m) => {
        const distance_km =
          userLoc && m.lat != null && m.lng != null
            ? Math.round(haversineKm(userLoc, { lat: m.lat, lng: m.lng }) * 10) / 10
            : null;
        return { m, distance_km };
      });
      // Prefer nearer if we have distance; otherwise keep existing rating/verified order.
      if (userLoc) {
        scored.sort((a, b) => {
          const da = a.distance_km ?? 9999;
          const db = b.distance_km ?? 9999;
          return da - db;
        });
      }
      return scored.slice(0, 3).map(({ m, distance_km }) => ({
        ...m,
        distance_km,
        reason: reasonFor(m, q, distance_km),
        badge: badgeFor(m, distance_km),
      }));
    }

    // === Smart Mode Router ===
    const mode = detectMode(q);

    // WEDDING MODE — build a complete Wedding Experience with sections.
    if (mode === "wedding") {
      const catIndex = await loadCategoryIndex();
      const rawSections = await Promise.all(
        WEDDING_MODE.sections!.map(async (spec) => ({
          spec,
          rows: await fetchSectionMerchants(spec, catIndex, 3),
        })),
      );
      const sections: GuideSection[] = rawSections
        .filter((s) => s.rows.length > 0)
        .map((s) => ({
          id: s.spec.id,
          icon: s.spec.icon,
          title: s.spec.title,
          merchants: enrich(s.rows),
        }));

      if (sections.length > 0) {
        const totalCount = sections.reduce((n, s) => n + s.merchants.length, 0);
        const aiMsg = await composeAiReply({
          q, lang, history,
          merchants: sections.flatMap((s) => s.merchants),
          places: [], intentKind: "occasion",
        });
        return {
          kind: "results",
          mode,
          message:
            aiMsg ||
            `Big day coming up! ✨ Here's everything you'll need — ${totalCount} handpicked options across ${sections.length} categories.`,
          merchants: [], // grouped via sections instead
          sections,
          followup: "Want a full wedding checklist, budget-friendly picks, or premium only?",
          chips: WEDDING_MODE.chips,
          resolvedQuery: q,
        };
      }
      // If DB has nothing for wedding, fall through to generic search (never dead-end).
    }

    // Strict single-mode search (food, healthcare, property, service, fitness, shopping, travel).
    if (mode !== "generic" && mode !== "wedding") {
      const spec = MODE_TABLE[mode];
      if (spec) {
        // Places are still valid for travel mode.
        if (mode === "travel" && wantsPlaces(q)) {
          let places = await searchPlaces(q);
          if (places.length === 0) places = await topPlaces();
          if (places.length > 0) {
            const aiMsg = await composeAiReply({ q, lang, history, merchants: [], places, intentKind: "travel" });
            return {
              kind: "results", mode,
              message: aiMsg || `Here ${places.length > 1 ? "are" : "is"} ${places.length} spot${places.length > 1 ? "s" : ""} worth visiting.`,
              merchants: [], places,
              followup: "Want nearby hotels or a food stop?",
              chips: spec.chips, resolvedQuery: q,
            };
          }
        }

        const catIndex = await loadCategoryIndex();
        const rows = await searchWithinMode(spec, normalized, catIndex, 6);
        if (rows.length > 0) {
          const top = enrich(rows);
          const aiMsg = await composeAiReply({
            q, lang, history, merchants: top, places: [], intentKind: mode,
          });
          return {
            kind: "results", mode,
            message: aiMsg || friendlyIntro(q, top.length, mode === "food" ? "food" : mode === "travel" ? "travel" : mode === "shopping" ? "shopping" : "generic"),
            merchants: top,
            followup: surpriseFollowup(mode === "food" ? "food" : mode === "travel" ? "travel" : "generic"),
            chips: spec.chips,
            resolvedQuery: q,
          };
        }
        // Nothing in whitelisted categories → refuse to fall back to unrelated ones.
        return {
          kind: "empty", mode,
          message: `I couldn't find a ${mode} match for "${q}" in Raipur yet. Try a related option below.`,
          merchants: [],
          chips: spec.chips,
          resolvedQuery: q,
        };
      }
    }

    // 1. Places-first: if the query looks travel/tourist related, try places DB first.
    if (wantsPlaces(q)) {
      let places = await searchPlaces(q);
      if (places.length === 0) places = await topPlaces();
      if (places.length > 0) {
        const aiMsg = await composeAiReply({ q, lang, history, merchants: [], places, intentKind: "travel" });
        return {
          kind: "results",
          message:
            aiMsg ||
            `Here ${places.length > 1 ? "are" : "is"} ${places.length} spot${places.length > 1 ? "s" : ""} worth visiting — check timings before heading out.`,
          merchants: [],
          places,
          followup: "Want nearby hotels or a food stop for any of these?",
          chips: contextualChips("travel"),
          resolvedQuery: q,
        };
      }
    }

    // 2. Try direct merchant search (with expanded intent term)
    let merchants = await searchMerchants(searchTerm);
    if (merchants.length === 0 && normalized && normalized !== searchTerm)
      merchants = await searchMerchants(normalized);
    if (merchants.length === 0) merchants = await searchMerchants(q);

    // 3. Fallback: try category-name search
    if (merchants.length === 0) {
      merchants = await searchByCategoryName(searchTerm);
      if (merchants.length === 0 && normalized) merchants = await searchByCategoryName(normalized);
    }

    if (merchants.length > 0) {
      const top = enrich(merchants);
      const aiMsg = await composeAiReply({
        q, lang, history, merchants: top, places: [], intentKind: intent.kind,
      });
      return {
        kind: "results",
        message: aiMsg || friendlyIntro(q, top.length, intent.kind),
        merchants: top,
        followup: surpriseFollowup(intent.kind),
        chips: contextualChips(intent.kind),
        resolvedQuery: q,
      };
    }

    // 4. Nothing in businesses — try places as a safety net if on-topic
    if (isOnTopic(q)) {
      const places = await searchPlaces(q);
      if (places.length > 0) {
        const aiMsg = await composeAiReply({ q, lang, history, merchants: [], places, intentKind: "travel" });
        return {
          kind: "results",
          message: aiMsg || `I found ${places.length} place${places.length > 1 ? "s" : ""} you may love to visit.`,
          merchants: [],
          places,
          followup: "Want nearby hotels or restaurants around these places?",
        };
      }
    }

    // 5. Only refuse if the user explicitly named another city.
    if (mentionsOtherCity(q)) {
      return {
        kind: "offtopic",
        message:
          "I only cover Raipur right now — try asking about food, shopping or places to visit here.",
        merchants: [],
        chips: contextualChips("generic"),
      };
    }

    // 6. Never dead-end: show similar popular Raipur picks.
    const fallback = enrich(await popularMerchants(intent.kind));
    if (fallback.length > 0) {
      const aiMsg = await composeAiReply({
        q, lang, history, merchants: fallback, places: [], intentKind: intent.kind, noResults: true,
      });
      return {
        kind: "results",
        message:
          aiMsg ||
          `I couldn't find an exact match for "${q}" yet, but you might like these similar places in Raipur.`,
        merchants: fallback,
        followup: surpriseFollowup(intent.kind),
        chips: contextualChips(intent.kind),
        resolvedQuery: q,
      };
    }

    const aiEmpty = await composeAiReply({
      q, lang, history, merchants: [], places: [], intentKind: intent.kind, noResults: true,
    });
    return {
      kind: "empty",
      message:
        aiEmpty ||
        `I couldn't find anything for "${q}" just yet. Try restaurants, cafes, hotels, doctors or shopping.`,
      merchants: [],
      chips: contextualChips(intent.kind),
    };
  });