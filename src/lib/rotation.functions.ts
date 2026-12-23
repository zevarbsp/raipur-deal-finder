import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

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

const COLS =
  "id, slug, name, tagline, cover_image_url, logo_url, rating_avg, rating_count, is_verified, vertical, plan_id, plan_expires_at, created_at, category:categories(slug, name), area:areas(slug, name)";

export type RotationMerchant = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  cover_image_url: string | null;
  logo_url: string | null;
  rating_avg: number;
  rating_count: number;
  is_verified: boolean;
  vertical: string;
  plan_id: string | null;
  plan_expires_at: string | null;
  created_at: string;
  category: { slug: string; name: string } | null;
  area: { slug: string; name: string } | null;
};

const Input = z.object({
  mode: z.enum(["recent", "trending"]),
  area: z.string().trim().min(1).max(60).optional(),
  limit: z.number().int().min(1).max(24).optional(),
  windowKey: z.number().int().optional(),
});

/**
 * Fair, weighted rotation of published merchants.
 * - "recent"   → newest first with verified/premium boost
 * - "trending" → highest rated with recency + verified/premium boost
 * Server returns a pool of 3×limit; client seeds+trims per 30-min window.
 */
export const getRotatedMerchants = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }): Promise<RotationMerchant[]> => {
    const supabase = publicClient();
    const limit = data.limit ?? 8;
    const pool = Math.min(limit * 3, 48);

    let q = supabase
      .from("merchants")
      .select(COLS)
      .eq("status", "approved")
      .eq("is_published", true)
      .eq("is_demo", false)
      .ilike("city", "raipur")
      .or("facets->>seed.is.null,facets->>seed.neq.demo")
      .is("deleted_at", null);

    if (data.area) {
      const { data: area } = await supabase
        .from("areas")
        .select("id")
        .eq("slug", data.area)
        .maybeSingle();
      if (area) q = q.eq("area_id", area.id);
    }

    if (data.mode === "recent") {
      q = q
        .order("created_at", { ascending: false })
        .order("is_verified", { ascending: false })
        .order("rating_avg", { ascending: false });
    } else {
      q = q
        .order("is_verified", { ascending: false })
        .order("rating_avg", { ascending: false })
        .order("rating_count", { ascending: false })
        .order("created_at", { ascending: false });
    }

    const { data: rows, error } = await q.limit(pool);
    if (error) throw new Error(error.message);
    return (rows ?? []) as unknown as RotationMerchant[];
  });