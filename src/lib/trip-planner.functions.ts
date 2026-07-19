import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  DEFAULT_ANSWERS,
  STOP_META,
  TRIP_TYPES,
  estimateCost,
  haversineKm,
  type ItineraryStop,
  type ItineraryStopKind,
  type TripAlert,
  type TripAnswers,
  type TripPlan,
  type TripWeather,
} from "@/lib/trip-planner";
import type { GuideMerchant, GuidePlace } from "@/lib/raipur-guide.functions";

function publicClient() {
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
}

const TRIP_TYPE_IDS = TRIP_TYPES.map((t) => t.id) as [string, ...string[]];

const AnswersSchema = z.object({
  tripType: z.enum(TRIP_TYPE_IDS),
  destination: z.string().trim().min(1).max(120),
  origin: z.string().trim().max(120).default("Raipur"),
  budget: z.number().int().min(0).max(10_000_000).default(5000),
  adults: z.number().int().min(1).max(20).default(2),
  children: z.number().int().min(0).max(20).default(0),
  durationDays: z.number().int().min(1).max(14).default(1),
  vehicle: z.enum(["car", "bike", "public"]).default("car"),
  tier: z.enum(["budget", "standard", "luxury"]).default("standard"),
  cuisine: z.string().trim().max(60).optional(),
  hotelRequired: z.boolean().default(false),
  shopping: z.boolean().default(true),
  adventure: z.boolean().default(false),
});

type MerchantRow = {
  id: string; slug: string; name: string; tagline: string | null;
  cover_image_url: string | null; logo_url: string | null;
  rating_avg: number | string; rating_count: number; is_verified: boolean;
  city: string; phone_e164: string | null; whatsapp_e164: string | null;
  address: string | null; lat: number | null; lng: number | null;
  category: { slug: string; name: string } | null;
  area: { slug: string; name: string } | null;
};

function toGuideMerchant(r: MerchantRow): GuideMerchant {
  return {
    id: r.id, slug: r.slug, name: r.name, tagline: r.tagline,
    cover_image_url: r.cover_image_url, logo_url: r.logo_url,
    rating_avg: Number(r.rating_avg) || 0, rating_count: r.rating_count,
    is_verified: r.is_verified, city: r.city,
    phone_e164: r.phone_e164, whatsapp_e164: r.whatsapp_e164,
    address: r.address, lat: r.lat, lng: r.lng,
    category: r.category, area: r.area,
  };
}

const MERCHANT_SELECT =
  "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, city, phone_e164, whatsapp_e164, address, lat, lng, category:categories(slug, name), area:areas(slug, name)";

async function fetchMerchantsByCategorySlugs(slugs: string[], limit = 6): Promise<GuideMerchant[]> {
  if (slugs.length === 0) return [];
  const sb = publicClient();
  const { data: cats } = await sb.from("categories").select("id").in("slug", slugs);
  const ids = (cats ?? []).map((c) => c.id);
  if (ids.length === 0) return [];
  const { data } = await sb
    .from("merchants")
    .select(MERCHANT_SELECT)
    .eq("status", "approved")
    .eq("is_published", true)
    .is("deleted_at", null)
    .in("category_id", ids)
    .order("is_verified", { ascending: false })
    .order("rating_avg", { ascending: false })
    .limit(limit);
  return (data as MerchantRow[] | null)?.map(toGuideMerchant) ?? [];
}

async function fetchPlaces(destination: string, tripType: TripAnswers["tripType"]): Promise<GuidePlace[]> {
  const sb = publicClient();
  let q = sb.from("places")
    .select("id, slug, name, category, description, address, distance_from_raipur_km, google_maps_url, lat, lng, best_time_to_visit, opening_hours, entry_fee, parking_available, family_friendly, couple_friendly, kids_friendly, images, tags, nearby_restaurants, nearby_hotels, nearby_petrol_pump, nearby_atm, rating_avg")
    .eq("is_published", true).limit(6);
  const flagMap: Record<string, string> = { family: "family_friendly", couple: "couple_friendly", kids: "kids_friendly" };
  const flag = flagMap[tripType];
  if (flag) q = q.eq(flag, true);
  if (destination && destination.toLowerCase() !== "raipur") {
    q = q.or(`name.ilike.%${destination}%,address.ilike.%${destination}%`);
  }
  const { data } = await q;
  const rows = (data ?? []) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: r.id as string, slug: r.slug as string, name: r.name as string,
    category: (r.category as string) ?? "attraction",
    description: (r.description as string) ?? null,
    address: (r.address as string) ?? null,
    distance_km: (r.distance_from_raipur_km as number) ?? null,
    google_maps_url: (r.google_maps_url as string) ?? null,
    lat: (r.lat as number) ?? null, lng: (r.lng as number) ?? null,
    best_time_to_visit: (r.best_time_to_visit as string) ?? null,
    opening_hours: (r.opening_hours as string) ?? null,
    entry_fee: (r.entry_fee as string) ?? null,
    parking_available: Boolean(r.parking_available),
    family_friendly: Boolean(r.family_friendly),
    couple_friendly: Boolean(r.couple_friendly),
    kids_friendly: Boolean(r.kids_friendly),
    images: (r.images as string[]) ?? [],
    tags: (r.tags as string[]) ?? [],
    nearby_restaurants: (r.nearby_restaurants as string[]) ?? [],
    nearby_hotels: (r.nearby_hotels as string[]) ?? [],
    nearby_petrol_pump: (r.nearby_petrol_pump as string[]) ?? [],
    nearby_atm: (r.nearby_atm as string[]) ?? [],
    rating_avg: Number(r.rating_avg) || 0,
  }));
}

function parseEntryFee(fee: string | null): number {
  if (!fee) return 0;
  const m = fee.match(/\d[\d,]*/);
  return m ? parseInt(m[0].replace(/,/g, ""), 10) || 0 : 0;
}

function pickMerchant(bucket: GuideMerchant[], used: Set<string>): GuideMerchant | null {
  const m = bucket.find((x) => !used.has(x.id));
  if (m) used.add(m.id);
  return m ?? null;
}

function buildItinerary(
  answers: TripAnswers, places: GuidePlace[],
  buckets: Record<string, GuideMerchant[]>,
): { itinerary: ItineraryStop[]; entryTotal: number } {
  const used = new Set<string>();
  const stops: ItineraryStop[] = [];
  const addStop = (kind: ItineraryStopKind, title: string, note: string, extra: Partial<ItineraryStop> = {}) => {
    stops.push({ kind, time: STOP_META[kind].time, title, note, ...extra });
  };

  addStop("morning", "Start the day", `Leave from ${answers.origin} early to avoid traffic.`);

  const breakfast = pickMerchant(buckets.breakfast, used);
  addStop("breakfast", breakfast ? breakfast.name : "Breakfast stop",
    breakfast ? `Fuel up at ${breakfast.name}${breakfast.area ? ` in ${breakfast.area.name}` : ""}.` : "Grab breakfast before you hit the road.",
    { merchant: breakfast });

  if (answers.vehicle !== "public") {
    const fuel = pickMerchant(buckets.fuel, used);
    addStop("fuel", fuel ? fuel.name : "Petrol pump",
      fuel ? `Top up your ${answers.vehicle} at ${fuel.name}.` : "Top up your tank before the highway.",
      { merchant: fuel });
  }

  const mainPlace = places[0] ?? null;
  addStop("sightseeing", mainPlace ? mainPlace.name : answers.destination,
    mainPlace ? `${mainPlace.description ?? "Explore the highlights"} — ${mainPlace.distance_km ?? "?"} km from Raipur.` : `Spend the morning exploring ${answers.destination}.`,
    { place: mainPlace });

  const lunch = pickMerchant(buckets.restaurant, used);
  addStop("lunch", lunch ? lunch.name : "Lunch",
    lunch ? `Enjoy ${answers.cuisine && answers.cuisine !== "any" ? answers.cuisine : "local"} cuisine at ${lunch.name}.` : "Sit down for a hearty lunch.",
    { merchant: lunch });

  if (answers.shopping) {
    const shop = pickMerchant(buckets.shopping, used);
    addStop("shopping", shop ? shop.name : "Local market",
      shop ? `Pick up souvenirs at ${shop.name}.` : "Browse the local bazaar for souvenirs.",
      { merchant: shop });
  }

  const cafe = pickMerchant(buckets.cafe, used);
  addStop("tea", cafe ? cafe.name : "Tea break",
    cafe ? `Recharge with chai at ${cafe.name}.` : "A quick tea break to recharge.",
    { merchant: cafe });

  const sunsetPlace = places[1] ?? mainPlace;
  addStop("sunset", sunsetPlace ? `${sunsetPlace.name} — Sunset` : "Sunset viewpoint",
    sunsetPlace ? `Golden-hour views around ${sunsetPlace.name}.` : "Find a viewpoint for sunset.",
    { place: sunsetPlace });

  const dinner = pickMerchant(buckets.dinner, used);
  addStop("dinner", dinner ? dinner.name : "Dinner",
    dinner ? `Wind down with dinner at ${dinner.name}.` : "End the day with a relaxed dinner.",
    { merchant: dinner });

  if (answers.hotelRequired) {
    const hotel = pickMerchant(buckets.hotel, used);
    addStop("hotel", hotel ? hotel.name : "Hotel check-in",
      hotel ? `Check into ${hotel.name} for the night.` : "Check into your hotel.",
      { merchant: hotel });
  }

  if (answers.tripType === "friends" || answers.tripType === "couple" || answers.tripType === "adventure") {
    addStop("night", "Night activities", "Bar, night market or a moonlit walk depending on your mood.");
  }

  addStop("return", "Head back", `Return to ${answers.origin}. Drive safe!`);

  const entryTotal = places.reduce((s, p) => s + parseEntryFee(p.entry_fee), 0);
  return { itinerary: stops, entryTotal };
}

async function fetchWeather(destination: string): Promise<TripWeather | null> {
  const key = process.env.LOVABLE_API_KEY;
  const gk = process.env.GOOGLE_MAPS_API_KEY;
  if (!key || !gk) return null;
  try {
    const geo = await fetch(
      `https://connector-gateway.lovable.dev/google_maps/maps/api/geocode/json?address=${encodeURIComponent(destination + ", Chhattisgarh, India")}`,
      { headers: { Authorization: `Bearer ${key}`, "X-Connection-Api-Key": gk } },
    );
    if (!geo.ok) return null;
    const gj = (await geo.json()) as { results?: Array<{ geometry?: { location?: { lat: number; lng: number } } }> };
    const loc = gj.results?.[0]?.geometry?.location;
    if (!loc) return null;
    const w = await fetch(
      `https://connector-gateway.lovable.dev/google_maps/weather/v1/currentConditions:lookup?location.latitude=${loc.lat}&location.longitude=${loc.lng}`,
      { headers: { Authorization: `Bearer ${key}`, "X-Connection-Api-Key": gk } },
    );
    if (!w.ok) return null;
    const wj = (await w.json()) as {
      temperature?: { degrees?: number };
      weatherCondition?: { description?: { text?: string } };
      precipitation?: { probability?: { percent?: number } };
    };
    return {
      temperature: wj.temperature?.degrees ?? null,
      condition: wj.weatherCondition?.description?.text ?? null,
      rainChance: wj.precipitation?.probability?.percent ?? null,
      sunrise: "06:00", sunset: "18:15", bestTimeToLeave: "06:30",
    };
  } catch { return null; }
}

function computeAlerts(weather: TripWeather | null, places: GuidePlace[]): TripAlert[] {
  const alerts: TripAlert[] = [];
  if (weather?.temperature != null && weather.temperature >= 40) {
    alerts.push({ level: "warn", message: `Extreme heat expected (${Math.round(weather.temperature)}°C). Carry water & sunscreen.` });
  }
  if (weather?.rainChance != null && weather.rainChance >= 60) {
    alerts.push({ level: "warn", message: `High rain probability (${weather.rainChance}%). Carry rain gear.` });
  }
  const day = new Date().getDay();
  if (day === 0 || day === 6) {
    alerts.push({ level: "info", message: "Weekend rush likely — start early and pre-book restaurants." });
  }
  const holiday = places.some((p) => (p.tags || []).some((t) => /holiday|closed/i.test(t)));
  if (holiday) alerts.push({ level: "warn", message: "One or more places may be closed on holidays. Verify before leaving." });
  return alerts;
}

export const buildTripPlan = createServerFn({ method: "POST" })
  .inputValidator((raw: unknown) => AnswersSchema.parse(raw))
  .handler(async ({ data }) => {
    const answers = { ...DEFAULT_ANSWERS, ...data } as TripAnswers;

    const [places, breakfast, restaurant, cafe, shopping, hotel, fuel, dinner] = await Promise.all([
      fetchPlaces(answers.destination, answers.tripType),
      fetchMerchantsByCategorySlugs(["cafes", "sweets", "restaurants"], 5),
      fetchMerchantsByCategorySlugs(["restaurants", "multicuisine", "north-indian", "south-indian"], 6),
      fetchMerchantsByCategorySlugs(["cafes"], 5),
      fetchMerchantsByCategorySlugs(["malls", "clothing", "shopping", "jewellery"], 5),
      fetchMerchantsByCategorySlugs(["hotels", "pg-hostels"], 5),
      fetchMerchantsByCategorySlugs(["fuel-stations"], 5),
      fetchMerchantsByCategorySlugs(["restaurants", "bars-pubs", "multicuisine"], 5),
    ]);

    const buckets = { breakfast, restaurant, cafe, shopping, hotel, fuel, dinner };
    const { itinerary, entryTotal } = buildItinerary(answers, places, buckets);

    let distanceKm = 0;
    const raipur = { lat: 21.2514, lng: 81.6296 };
    let last = raipur;
    for (const p of places) {
      if (p.lat != null && p.lng != null) {
        distanceKm += haversineKm(last, { lat: p.lat, lng: p.lng });
        last = { lat: p.lat, lng: p.lng };
      }
    }
    distanceKm += haversineKm(last, raipur);
    distanceKm = Math.round(distanceKm);

    const weather = await fetchWeather(answers.destination);
    const alerts = computeAlerts(weather, places);
    const cost = estimateCost(answers, distanceKm, entryTotal);

    const uniq = new Map<string, GuideMerchant>();
    itinerary.forEach((s) => { if (s.merchant) uniq.set(s.merchant.id, s.merchant); });

    const title = (TRIP_TYPES.find((t) => t.id === answers.tripType)?.label ?? "Trip") +
      " — " + (answers.destination || "Raipur");

    const plan: Omit<TripPlan, "id" | "slug" | "createdAt"> = {
      title, tripType: answers.tripType, destination: answers.destination,
      params: answers, itinerary, cost, weather, alerts,
      placesCovered: places, merchantsCovered: [...uniq.values()],
      coverImageUrl: places[0]?.images?.[0] ?? null,
      totalDistanceKm: distanceKm,
    };
    return plan;
  });

export const saveTripPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({
    title: z.string().trim().min(1).max(160),
    tripType: z.enum(TRIP_TYPE_IDS),
    destination: z.string().trim().max(120),
    params: z.record(z.string(), z.unknown()),
    itinerary: z.array(z.record(z.string(), z.unknown())),
    cost: z.record(z.string(), z.unknown()),
    weather: z.record(z.string(), z.unknown()).nullable(),
    alerts: z.array(z.record(z.string(), z.unknown())),
    placesCovered: z.array(z.record(z.string(), z.unknown())),
    merchantsCovered: z.array(z.record(z.string(), z.unknown())),
    coverImageUrl: z.string().url().nullable(),
    totalDistanceKm: z.number(),
    isPublic: z.boolean().default(true),
  }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("trip_plans")
      .insert({
        user_id: userId, title: data.title, trip_type: data.tripType,
        destination: data.destination,
        params: data.params as unknown as never,
        itinerary: data.itinerary as unknown as never,
        cost: data.cost as unknown as never,
        weather: data.weather as unknown as never,
        alerts: data.alerts as unknown as never,
        places_covered: data.placesCovered as unknown as never,
        merchants_covered: data.merchantsCovered as unknown as never,
        cover_image_url: data.coverImageUrl,
        is_public: data.isPublic,
      })
      .select("id, share_slug")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id as string, slug: row.share_slug as string };
  });

export const getTripPlan = createServerFn({ method: "GET" })
  .inputValidator((raw: unknown) => z.object({ slug: z.string().min(1).max(40) }).parse(raw))
  .handler(async ({ data }) => {
    const sb = publicClient();
    const { data: row } = await sb.from("trip_plans").select("*")
      .eq("share_slug", data.slug).eq("is_public", true).maybeSingle();
    if (!row) return null;
    return {
      id: row.id as string, slug: row.share_slug as string,
      title: row.title as string,
      tripType: row.trip_type as TripAnswers["tripType"],
      destination: (row.destination as string) ?? "",
      params: row.params as unknown as TripAnswers,
      itinerary: row.itinerary as unknown as ItineraryStop[],
      cost: row.cost as unknown as TripPlan["cost"],
      weather: row.weather as unknown as TripWeather | null,
      alerts: row.alerts as unknown as TripAlert[],
      placesCovered: row.places_covered as unknown as GuidePlace[],
      merchantsCovered: row.merchants_covered as unknown as GuideMerchant[],
      coverImageUrl: row.cover_image_url as string | null,
      totalDistanceKm: 0,
      createdAt: row.created_at as string,
    } as TripPlan;
  });
