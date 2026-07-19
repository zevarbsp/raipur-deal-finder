import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function publicClient() {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
  return createClient<Database>(process.env.SUPABASE_URL!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

const LIST_COLS =
  "id, slug, name, category, description, cover_image, images, gallery, tags, trip_type, distance_km, travel_time, rating_avg, popularity_score, family_friendly, couple_friendly, kids_friendly, entry_fee, best_time_to_visit, lat, lng";

export type PlaceCard = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string | null;
  cover_image: string | null;
  images: string[];
  gallery: string[];
  tags: string[];
  trip_type: string[];
  distance_km: number | null;
  travel_time: string | null;
  rating_avg: number;
  popularity_score: number;
  family_friendly: boolean;
  couple_friendly: boolean;
  kids_friendly: boolean;
  entry_fee: string | null;
  best_time_to_visit: string | null;
  lat: number | null;
  lng: number | null;
};

function coverOf(p: any): string | null {
  return p.cover_image || (p.images && p.images[0]) || (p.gallery && p.gallery[0]) || null;
}

export const listPlaces = createServerFn({ method: "GET" })
  .inputValidator((input: { category?: string; trip?: string; limit?: number } | undefined) =>
    z
      .object({
        category: z.string().trim().min(1).max(60).optional(),
        trip: z.string().trim().min(1).max(60).optional(),
        limit: z.number().int().positive().max(100).optional(),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data }) => {
    const sb = publicClient();
    let q = sb
      .from("places")
      .select(LIST_COLS)
      .eq("is_published", true)
      .order("popularity_score", { ascending: false })
      .order("sort_order", { ascending: true })
      .limit(data.limit ?? 60);
    if (data.category) q = q.ilike("category", data.category);
    if (data.trip) q = q.contains("trip_type", [data.trip]);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []) as unknown as PlaceCard[];
  });

export const getPlaceBySlug = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) =>
    z.object({ slug: z.string().min(1).max(120) }).parse(input),
  )
  .handler(async ({ data }) => {
    const sb = publicClient();
    const { data: place, error } = await sb
      .from("places")
      .select("*")
      .eq("slug", data.slug)
      .eq("is_published", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!place) return null;
    const p: any = place;

    const { data: similar } = await sb
      .from("places")
      .select(LIST_COLS)
      .eq("is_published", true)
      .eq("category", p.category)
      .neq("id", p.id)
      .order("popularity_score", { ascending: false })
      .limit(6);

    let merchants: any[] = [];
    const lat = p.lat as number | null;
    const lng = p.lng as number | null;
    if (lat != null && lng != null) {
      const d = 0.25;
      const { data: m } = await sb
        .from("merchants")
        .select("id, slug, name, tagline, cover_image_url, rating_avg, category:categories(slug,name), area:areas(slug,name)")
        .eq("is_published", true)
        .gte("lat", lat - d)
        .lte("lat", lat + d)
        .gte("lng", lng - d)
        .lte("lng", lng + d)
        .order("rating_avg", { ascending: false })
        .limit(8);
      merchants = m ?? [];
    }

    return {
      place: p,
      similar: (similar ?? []) as unknown as PlaceCard[],
      merchants,
      cover: coverOf(p),
    };
  });

export const listPlacesFacets = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb
    .from("places")
    .select("category, trip_type")
    .eq("is_published", true);
  if (error) throw new Error(error.message);
  const cats = new Map<string, number>();
  const trips = new Map<string, number>();
  for (const r of (data ?? []) as { category: string; trip_type: string[] | null }[]) {
    cats.set(r.category, (cats.get(r.category) ?? 0) + 1);
    for (const t of r.trip_type ?? []) trips.set(t, (trips.get(t) ?? 0) + 1);
  }
  return {
    categories: [...cats.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    trips: [...trips.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
  };
});

const AI_MODEL = "google/gemini-3-flash-preview";

export const enrichPlaceAi = createServerFn({ method: "POST" })
  .inputValidator((input: { slug: string; force?: boolean }) =>
    z.object({ slug: z.string().min(1).max(120), force: z.boolean().optional() }).parse(input),
  )
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) return { ok: false as const, reason: "no_api_key" };

    const sb = publicClient();
    const { data: place } = await sb
      .from("places")
      .select("id, slug, name, category, description, address, distance_km, travel_guide_md, faqs, itinerary, travel_tips, safety_tips, highlights, ai_generated_at")
      .eq("slug", data.slug)
      .eq("is_published", true)
      .maybeSingle();
    if (!place) return { ok: false as const, reason: "not_found" };
    const p: any = place;

    const alreadyEnriched =
      p.ai_generated_at &&
      p.travel_guide_md &&
      Array.isArray(p.faqs) && p.faqs.length > 0 &&
      Array.isArray(p.travel_tips) && p.travel_tips.length > 0;
    if (alreadyEnriched && !data.force) return { ok: true as const, cached: true };

    const prompt = `You write travel guides for Raipur (Chhattisgarh, India).
Place: ${p.name}
Category: ${p.category}
Address: ${p.address ?? "near Raipur"}
Distance from Raipur: ${p.distance_km ?? "unknown"} km
Existing description: ${p.description ?? "n/a"}

Return a strict JSON object with keys:
- guide_md (string, 180-260 words, markdown, engaging travel guide)
- highlights (string[], 5 items, each 3-6 words)
- travel_tips (string[], 5 items, each 1 sentence)
- safety_tips (string[], 4 items, each 1 sentence)
- faqs (array of {q,a}, 6 items, concise)
- itinerary (object with title:string, stops: array of {time,title,description}, 5-6 stops for a one-day trip starting from Raipur)

Only return JSON, no prose, no markdown fences.`;

    let json: any = null;
    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Lovable-API-Key": key,
        },
        body: JSON.stringify({
          model: AI_MODEL,
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        return { ok: false as const, reason: `ai_${res.status}`, detail: text.slice(0, 200) };
      }
      const body = await res.json();
      const content = body?.choices?.[0]?.message?.content;
      json = typeof content === "string" ? JSON.parse(content) : content;
    } catch (e) {
      return { ok: false as const, reason: "ai_error", detail: String(e).slice(0, 200) };
    }
    if (!json || typeof json !== "object") return { ok: false as const, reason: "bad_ai_json" };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: Record<string, unknown> = {
      travel_guide_md: typeof json.guide_md === "string" ? json.guide_md : p.travel_guide_md,
      highlights: Array.isArray(json.highlights) ? json.highlights.slice(0, 8).map(String) : p.highlights,
      travel_tips: Array.isArray(json.travel_tips) ? json.travel_tips.slice(0, 8).map(String) : p.travel_tips,
      safety_tips: Array.isArray(json.safety_tips) ? json.safety_tips.slice(0, 8).map(String) : p.safety_tips,
      faqs: Array.isArray(json.faqs) ? json.faqs.slice(0, 10) : p.faqs,
      itinerary: json.itinerary ?? p.itinerary,
      ai_generated_at: new Date().toISOString(),
    };
    const { error: upErr } = await supabaseAdmin.from("places").update(patch).eq("id", p.id);
    if (upErr) return { ok: false as const, reason: "db_write", detail: upErr.message };
    return { ok: true as const, cached: false };
  });

export const togglePlaceSave = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { placeId: string }) =>
    z.object({ placeId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: existing } = await supabase
      .from("saved_places")
      .select("id")
      .eq("user_id", userId)
      .eq("place_id", data.placeId)
      .maybeSingle();
    if (existing) {
      await supabase.from("saved_places").delete().eq("id", existing.id);
      return { saved: false };
    }
    await supabase.from("saved_places").insert({ user_id: userId, place_id: data.placeId });
    return { saved: true };
  });
