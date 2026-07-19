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
};

export type GuideReply = {
  kind: "results" | "empty" | "offtopic" | "error";
  message: string;
  merchants: GuideMerchant[];
  followup?: string;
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
];

function isOnTopic(q: string): boolean {
  const s = q.toLowerCase();
  return TOPIC_KEYWORDS.some((k) => s.includes(k));
}

function escapeLike(q: string) {
  return q.replace(/[%_,]/g, (m) => `\\${m}`);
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
    .limit(8);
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
    .limit(8);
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
    z.object({ q: z.string().trim().min(1).max(200) }).parse(data),
  )
  .handler(async ({ data }): Promise<GuideReply> => {
    const q = data.q;

    // 1. Try direct merchant search
    let merchants = await searchMerchants(q);

    // 2. Fallback: try category-name search
    if (merchants.length === 0) {
      merchants = await searchByCategoryName(q);
    }

    if (merchants.length > 0) {
      return {
        kind: "results",
        message: `Here are ${merchants.length} great option${merchants.length > 1 ? "s" : ""} in Raipur for "${q}".`,
        merchants,
        followup: "Would you like more options?",
      };
    }

    // 3. Nothing in DB — decide whether to refuse or lightly suggest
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