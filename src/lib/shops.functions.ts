import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  SHOP_DETAIL_COLUMNS,
  SHOP_LIST_COLUMNS,
  slugify,
  type MerchantDetail,
  type MerchantListItem,
} from "./shops";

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

const ListInput = z.object({
  category: z.string().trim().min(1).max(60).optional(),
  area: z.string().trim().min(1).max(60).optional(),
  search: z.string().trim().max(80).optional(),
  limit: z.number().int().min(1).max(60).optional(),
});

export const listShops = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => ListInput.parse(data ?? {}))
  .handler(async ({ data }): Promise<MerchantListItem[]> => {
    const supabase = publicClient();
    let q = supabase
      .from("merchants")
      .select(SHOP_LIST_COLUMNS)
      .eq("vertical", "shops")
      .eq("status", "approved")
      .eq("is_published", true)
      .order("is_verified", { ascending: false })
      .order("rating_avg", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(data.limit ?? 30);

    if (data.search) q = q.ilike("name", `%${data.search}%`);

    if (data.category) {
      const { data: cat } = await supabase
        .from("categories")
        .select("id")
        .eq("vertical", "shops")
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
    return (rows ?? []) as unknown as MerchantListItem[];
  });

export const getShopBySlug = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ slug: z.string().trim().min(1).max(80) }).parse(data),
  )
  .handler(async ({ data }): Promise<MerchantDetail | null> => {
    const supabase = publicClient();
    const { data: row, error } = await supabase
      .from("merchants")
      .select(SHOP_DETAIL_COLUMNS)
      .eq("slug", data.slug)
      .eq("status", "approved")
      .eq("is_published", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (row as unknown as MerchantDetail | null) ?? null;
  });

export const listShopFacets = createServerFn({ method: "GET" }).handler(
  async () => {
    const supabase = publicClient();
    const [cats, areas] = await Promise.all([
      supabase
        .from("categories")
        .select("slug, name, icon, sort_order")
        .eq("vertical", "shops")
        .eq("is_active", true)
        .order("sort_order"),
      supabase
        .from("areas")
        .select("slug, name, sort_order")
        .eq("is_active", true)
        .order("sort_order"),
    ]);
    if (cats.error) throw new Error(cats.error.message);
    if (areas.error) throw new Error(areas.error.message);
    return { categories: cats.data ?? [], areas: areas.data ?? [] };
  },
);

const CreateInput = z.object({
  name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(160).optional(),
  description: z.string().trim().max(4000).optional(),
  category_slug: z.string().trim().min(1).max(60),
  area_slug: z.string().trim().min(1).max(60),
  address: z.string().trim().max(240).optional(),
  phone_e164: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{8,15}$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  whatsapp_e164: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{8,15}$/, "Enter a valid WhatsApp number")
    .optional()
    .or(z.literal("")),
  website: z.string().trim().url().max(240).optional().or(z.literal("")),
});

export const createMyShop = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => CreateInput.parse(data))
  .handler(async ({ data, context }) => {
    const supabase = context.supabase;

    const [{ data: cat, error: catErr }, { data: area, error: areaErr }] =
      await Promise.all([
        supabase
          .from("categories")
          .select("id")
          .eq("vertical", "shops")
          .eq("slug", data.category_slug)
          .maybeSingle(),
        supabase
          .from("areas")
          .select("id")
          .eq("slug", data.area_slug)
          .maybeSingle(),
      ]);
    if (catErr) throw new Error(catErr.message);
    if (areaErr) throw new Error(areaErr.message);
    if (!cat) throw new Error("Please choose a valid category");
    if (!area) throw new Error("Please choose a valid area");

    const base = slugify(data.name);
    const suffix = Math.random().toString(36).slice(2, 6);
    const slug = `${base}-${suffix}`;

    const insert = {
      slug,
      name: data.name,
      tagline: data.tagline || null,
      description: data.description || null,
      vertical: "shops" as const,
      category_id: cat.id,
      area_id: area.id,
      address: data.address || null,
      phone_e164: data.phone_e164 || null,
      whatsapp_e164: data.whatsapp_e164 || null,
      website: data.website || null,
      owner_user_id: context.userId,
      status: "pending" as const,
      is_published: false,
      is_verified: false,
    };

    const { data: row, error } = await supabase
      .from("merchants")
      .insert(insert)
      .select("id, slug, name, status")
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const listMyShops = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("merchants")
      .select(
        "id, slug, name, tagline, cover_image_url, status, is_published, is_verified, rating_avg, rating_count, created_at, category:categories(slug, name), area:areas(slug, name)",
      )
      .eq("owner_user_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });