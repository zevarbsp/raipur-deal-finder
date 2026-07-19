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
};

export type GuideReply = {
  kind: "results" | "empty" | "offtopic" | "error";
  message: string;
  merchants: GuideMerchant[];
  places?: GuidePlace[];
  followup?: string;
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

function wantsPlaces(q: string): boolean {
  const s = q.toLowerCase();
  return PLACE_KEYWORDS.some((k) => s.includes(k));
}

function isOnTopic(q: string): boolean {
  const s = q.toLowerCase();
  return TOPIC_KEYWORDS.some((k) => s.includes(k));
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

function friendlyIntro(q: string, n: number): string {
  const openers = [
    `Got you! Here ${n > 1 ? "are" : "is"} ${n} spot${n > 1 ? "s" : ""} in Raipur I'd genuinely recommend for "${q}".`,
    `Nice pick 👌 I've shortlisted ${n} great option${n > 1 ? "s" : ""} for "${q}" — see what fits you best.`,
    `Here's what a local friend would suggest for "${q}" — ${n} handpicked option${n > 1 ? "s" : ""} below.`,
  ];
  return openers[Math.floor(Math.random() * openers.length)];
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

/**
 * Raipur Guide server function.
 * Database-first: only calls Gemini when DB has 0 results AND query is on-topic,
 * to keep AI usage (and cost) minimal.
 */
export const askRaipurGuide = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        q: z.string().trim().min(1).max(200),
        lat: z.number().gte(-90).lte(90).optional(),
        lng: z.number().gte(-180).lte(180).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<GuideReply> => {
    const q = data.q;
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
      }));
    }

    // 1. Places-first: if the query looks travel/tourist related, try places DB first.
    if (wantsPlaces(q)) {
      let places = await searchPlaces(q);
      if (places.length === 0) places = await topPlaces();
      if (places.length > 0) {
        return {
          kind: "results",
          message: `Here are ${places.length} great place${places.length > 1 ? "s" : ""} to visit in and around Raipur.`,
          merchants: [],
          places,
          followup: "Want nearby hotels, resorts or restaurants for any of these?",
        };
      }
    }

    // 2. Try direct merchant search
    let merchants = await searchMerchants(q);

    // 3. Fallback: try category-name search
    if (merchants.length === 0) {
      merchants = await searchByCategoryName(q);
    }

    if (merchants.length > 0) {
      const top = enrich(merchants);
      return {
        kind: "results",
        message: friendlyIntro(q, top.length),
        merchants: top,
        followup: "Want me to show a few more or narrow down by area/budget?",
      };
    }

    // 4. Nothing in businesses — try places as a safety net if on-topic
    if (isOnTopic(q)) {
      const places = await searchPlaces(q);
      if (places.length > 0) {
        return {
          kind: "results",
          message: `I found ${places.length} place${places.length > 1 ? "s" : ""} you may love to visit.`,
          merchants: [],
          places,
          followup: "Want nearby hotels or restaurants around these places?",
        };
      }
    }

    // 5. Nothing in DB — decide whether to refuse or lightly suggest
    if (!isOnTopic(q)) {
      return {
        kind: "offtopic",
        message:
          "I'm Raipur Guide. I specialize in helping you discover businesses, services and information related to Raipur.",
        merchants: [],
      };
    }

    // 4. On-topic but zero DB results — optional Gemini short suggestion.
    const key = process.env.LOVABLE_API_KEY;
    if (!key) {
      return {
        kind: "empty",
        message: `I couldn't find any listings for "${q}" yet. Try a broader term like restaurants, jewellery or doctors near you.`,
        merchants: [],
      };
    }
    try {
      const res = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              {
                role: "system",
                content:
                  "You are Raipur Guide, a strictly local assistant for Raipur, Chhattisgarh. Only answer questions about local businesses, restaurants, hotels, doctors, jobs, property, offers, and services in Raipur. If the user asks anything else (coding, general knowledge, sports, etc.), reply exactly: \"I'm Raipur Guide. I specialize in helping you discover businesses, services and information related to Raipur.\" Otherwise, in 1-2 short sentences, suggest what category or nearby area the user could search on Raipur Deal. Never invent business names or phone numbers.",
              },
              { role: "user", content: q },
            ],
            max_tokens: 120,
            temperature: 0.3,
          }),
        },
      );
      if (!res.ok) throw new Error(`gateway ${res.status}`);
      const j = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const reply =
        j.choices?.[0]?.message?.content?.trim() ||
        `I couldn't find matches for "${q}". Try browsing restaurants, hotels, doctors or jewellery.`;
      return { kind: "empty", message: reply, merchants: [] };
    } catch {
      return {
        kind: "empty",
        message: `I couldn't find any listings for "${q}" yet. Try a broader term like restaurants, jewellery or doctors near you.`,
        merchants: [],
      };
    }
  });