import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { SHOP_LIST_COLUMNS, type MerchantListItem } from "./shops";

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

const VERTICALS = [
  "shops",
  "restaurants",
  "services",
  "property",
  "rentals",
  "marketplace",
  "classifieds",
  "jobs",
  "events",
] as const;

const ListInput = z.object({
  q: z.string().trim().max(80).optional(),
  vertical: z.enum(VERTICALS).optional(),
  verticals: z.array(z.enum(VERTICALS)).optional(),
  category: z.string().trim().max(60).optional(),
  categories: z.array(z.string().trim().max(60)).optional(),
  area: z.string().trim().max(60).optional(),
  minRating: z.number().min(0).max(5).optional(),
  verified: z.boolean().optional(),
  namePattern: z.string().trim().max(60).optional(),
  sort: z.enum(["featured", "rating", "newest", "name"]).optional(),
  limit: z.number().int().min(1).max(200).optional(),
});

export type DirectoryListItem = MerchantListItem & {
  vertical: string;
  phone_e164: string | null;
  whatsapp_e164: string | null;
  address: string | null;
};

const DIR_COLUMNS = `${SHOP_LIST_COLUMNS}, vertical, phone_e164, whatsapp_e164, address`;

export const listDirectory = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => ListInput.parse(data ?? {}))
  .handler(async ({ data }): Promise<DirectoryListItem[]> => {
    const supabase = publicClient();
    let q = supabase
      .from("merchants")
      .select(DIR_COLUMNS)
      .eq("status", "approved")
      .eq("is_published", true)
      .eq("is_demo", false)
      .or("facets->>seed.is.null,facets->>seed.neq.demo")
      .ilike("city", "raipur")
      .is("deleted_at", null)
      .limit(data.limit ?? 60);

    if (data.vertical) q = q.eq("vertical", data.vertical);
    if (data.verticals?.length) q = q.in("vertical", data.verticals);
    if (data.verified) q = q.eq("is_verified", true);
    if (typeof data.minRating === "number")
      q = q.gte("rating_avg", data.minRating);
    if (data.q) q = q.ilike("name", `%${data.q}%`);
    if (data.namePattern) q = q.ilike("name", `%${data.namePattern}%`);

    if (data.category || data.categories?.length) {
      const slugs = data.categories ?? [data.category!];
      const { data: cats } = await supabase
        .from("categories")
        .select("id")
        .in("slug", slugs);
      const ids = (cats ?? []).map((c) => c.id);
      if (!ids.length) return [];
      q = q.in("category_id", ids);
    }
    if (data.area) {
      const { data: area } = await supabase
        .from("areas")
        .select("id")
        .eq("slug", data.area)
        .ilike("city", "raipur")
        .eq("is_active", true)
        .maybeSingle();
      if (!area) return [];
      q = q.eq("area_id", area.id);
    }

    switch (data.sort ?? "featured") {
      case "rating":
        q = q.order("rating_avg", { ascending: false });
        break;
      case "newest":
        q = q.order("created_at", { ascending: false });
        break;
      case "name":
        q = q.order("name", { ascending: true });
        break;
      default:
        q = q
          .order("is_verified", { ascending: false })
          .order("rating_avg", { ascending: false })
          .order("created_at", { ascending: false });
    }

    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []) as unknown as DirectoryListItem[];
  });

export const listDirectoryFacets = createServerFn({ method: "GET" }).handler(
  async () => {
    const supabase = publicClient();
    const [cats, areas] = await Promise.all([
      supabase
        .from("categories")
        .select("slug, name, vertical")
        .eq("is_active", true)
        .order("vertical")
        .order("sort_order"),
      supabase
        .from("areas")
        .select("slug, name")
        .ilike("city", "raipur")
        .eq("is_active", true)
        .order("sort_order"),
    ]);
    if (cats.error) throw new Error(cats.error.message);
    if (areas.error) throw new Error(areas.error.message);
    return { categories: cats.data ?? [], areas: areas.data ?? [] };
  },
);

const PhoneInput = z.object({
  q: z.string().trim().max(80).optional(),
  vertical: z.enum(VERTICALS).optional(),
  limit: z.number().int().min(1).max(500).optional(),
});

export type PhoneEntry = {
  id: string;
  slug: string;
  name: string;
  vertical: string;
  phone_e164: string | null;
  whatsapp_e164: string | null;
  address: string | null;
  city: string | null;
  category: { name: string } | null;
  area: { name: string } | null;
};

export const listPhoneDirectory = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => PhoneInput.parse(data ?? {}))
  .handler(async ({ data }): Promise<PhoneEntry[]> => {
    const supabase = publicClient();
    let q = supabase
      .from("merchants")
      .select(
        "id, slug, name, vertical, phone_e164, whatsapp_e164, address, city, category:categories(name), area:areas(name)",
      )
      .eq("status", "approved")
      .eq("is_published", true)
      .eq("is_demo", false)
      .or("facets->>seed.is.null,facets->>seed.neq.demo")
      .ilike("city", "raipur")
      .is("deleted_at", null)
      .not("phone_e164", "is", null)
      .order("name", { ascending: true })
      .limit(data.limit ?? 200);
    if (data.vertical) q = q.eq("vertical", data.vertical);
    if (data.q) q = q.ilike("name", `%${data.q}%`);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []) as unknown as PhoneEntry[];
  });