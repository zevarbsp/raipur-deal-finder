import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin, logActivity } from "./audit";

/* ---------------- Merchants (Businesses) ---------------- */

export const listMerchants = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("merchants")
      .select(
        "id, slug, name, vertical, status, is_published, is_verified, is_demo, city, rating_avg, rating_count, created_at, category:categories(name), area:areas(name)",
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const merchantUpdate = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).optional(),
  tagline: z.string().nullish(),
  description: z.string().nullish(),
  address: z.string().nullish(),
  phone_e164: z.string().nullish(),
  whatsapp_e164: z.string().nullish(),
  email: z.string().nullish(),
  website: z.string().nullish(),
  status: z.enum(["pending", "approved", "rejected", "suspended"]).optional(),
  is_published: z.boolean().optional(),
  is_verified: z.boolean().optional(),
});

export const updateMerchant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => merchantUpdate.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { id, ...patch } = data;
    const { error } = await context.supabase.from("merchants").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "update", entityType: "merchant", entityId: id,
      summary: `Updated merchant ${id}`, diff: patch,
    });
    return { ok: true };
  });

export const deleteMerchant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("merchants").update({ deleted_at: new Date().toISOString() }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "merchant", entityId: data.id,
      summary: `Soft-deleted merchant ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Categories ---------------- */

export const listCategories = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("categories")
      .select("*")
      .order("vertical", { ascending: true })
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const categoryInput = z.object({
  id: z.string().uuid().optional(),
  vertical: z.enum(["shops","restaurants","services","property","rentals","marketplace","jobs","events"]),
  slug: z.string().min(1),
  name: z.string().min(1),
  icon: z.string().nullish(),
  sort_order: z.number().int().default(0),
  is_active: z.boolean().default(true),
});

export const upsertCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => categoryInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error, data: row } = await context.supabase
      .from("categories").upsert(data).select().single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "category", entityId: row.id,
      summary: `Saved category ${data.name}`,
    });
    return row;
  });

export const deleteCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("categories").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "category", entityId: data.id,
      summary: `Deleted category ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Areas ---------------- */

export const listAreas = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("areas").select("*").order("city").order("sort_order");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const areaInput = z.object({
  id: z.string().uuid().optional(),
  city: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  sort_order: z.number().int().default(0),
  is_active: z.boolean().default(true),
});

export const upsertArea = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => areaInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error, data: row } = await context.supabase
      .from("areas").upsert(data).select().single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "area", entityId: row.id,
      summary: `Saved area ${data.name}`,
    });
    return row;
  });

export const deleteArea = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("areas").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "area", entityId: data.id,
      summary: `Deleted area ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Reviews ---------------- */

export const listReviews = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("reviews")
      .select("id, rating, body, is_approved, created_at, merchant:merchants(name), user_id")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const moderateReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string; approve: boolean }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("reviews").update({ is_approved: data.approve }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.approve ? "approve" : "reject",
      entityType: "review", entityId: data.id,
      summary: `${data.approve ? "Approved" : "Rejected"} review ${data.id}`,
    });
    return { ok: true };
  });

export const deleteReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("reviews").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "review", entityId: data.id,
      summary: `Deleted review ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Users & Roles ---------------- */

export const listUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const [{ data: profiles }, { data: roles }] = await Promise.all([
      context.supabase.from("profiles")
        .select("id, full_name, phone, avatar_url, city, created_at")
        .order("created_at", { ascending: false }).limit(1000),
      context.supabase.from("user_roles").select("user_id, role"),
    ]);
    const roleMap = new Map<string, string[]>();
    (roles ?? []).forEach((r: any) => {
      const list = roleMap.get(r.user_id) ?? [];
      list.push(r.role);
      roleMap.set(r.user_id, list);
    });
    return (profiles ?? []).map((p: any) => ({ ...p, roles: roleMap.get(p.id) ?? [] }));
  });

const ALL_ROLES = [
  "customer","vendor_owner","vendor_staff",
  "super_admin","city_admin","moderator","content_manager",
  "marketing_manager","seo_manager","vendor_manager","support",
] as const;

export const assignRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { userId: string; role: string; grant: boolean }) => {
    if (!ALL_ROLES.includes(v.role as any)) throw new Error("Invalid role");
    return v;
  })
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    if (data.grant) {
      const { error } = await context.supabase.from("user_roles")
        .insert({ user_id: data.userId, role: data.role as any });
      if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    } else {
      const { error } = await context.supabase.from("user_roles")
        .delete().eq("user_id", data.userId).eq("role", data.role as any);
      if (error) throw new Error(error.message);
    }
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "assign", entityType: "user_role", entityId: data.userId,
      summary: `${data.grant ? "Granted" : "Revoked"} ${data.role} for ${data.userId}`,
    });
    return { ok: true };
  });

export const ADMIN_ROLE_OPTIONS = ALL_ROLES;

/* ---------------- Vendors ---------------- */

export const listVendors = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("merchants")
      .select("id, name, slug, vertical, status, is_published, is_verified, plan_id, plan_expires_at, owner_user_id, rating_avg, rating_count, created_at, plan:subscription_plans(name)")
      .not("owner_user_id", "is", null)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const setMerchantVerified = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string; verified: boolean }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("merchants")
      .update({ is_verified: data.verified }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.verified ? "approve" : "reject",
      entityType: "merchant", entityId: data.id,
      summary: `${data.verified ? "Verified" : "Unverified"} merchant ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Homepage sections ---------------- */

export const listHomepageSections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("homepage_sections").select("*")
      .is("deleted_at", null)
      .order("position", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const homepageInput = z.object({
  id: z.string().uuid().optional(),
  key: z.string().min(1),
  title: z.string().nullish(),
  subtitle: z.string().nullish(),
  layout: z.enum(["hero","grid","carousel","list","banner","cta"]),
  source: z.enum(["auto","manual","query"]),
  filters: z.record(z.string(), z.any()).default({}),
  manual_items: z.array(z.any()).default([]),
  item_limit: z.number().int().min(1).max(60).default(12),
  sort_by: z.string().nullish(),
  position: z.number().int().default(0),
  enabled: z.boolean().default(true),
  visible_desktop: z.boolean().default(true),
  visible_mobile: z.boolean().default(true),
  background: z.string().nullish(),
  cta_label: z.string().nullish(),
  cta_url: z.string().nullish(),
});

export const upsertHomepageSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => homepageInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: row, error } = await context.supabase
      .from("homepage_sections").upsert(data).select().single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "homepage_section", entityId: row.id,
      summary: `Saved homepage section ${data.key}`,
    });
    return row;
  });

export const deleteHomepageSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("homepage_sections").update({ deleted_at: new Date().toISOString() }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "homepage_section", entityId: data.id,
      summary: `Deleted homepage section ${data.id}`,
    });
    return { ok: true };
  });

export const reorderHomepageSections = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { order: Array<{ id: string; position: number }> }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    for (const it of data.order) {
      const { error } = await context.supabase
        .from("homepage_sections").update({ position: it.position }).eq("id", it.id);
      if (error) throw new Error(error.message);
    }
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "update", entityType: "homepage_section",
      summary: `Reordered ${data.order.length} homepage sections`,
    });
    return { ok: true };
  });

/* ---------------- Menus ---------------- */

export const listMenus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("menus").select("*").order("location");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const menuInput = z.object({
  id: z.string().uuid().optional(),
  location: z.string().min(1),
  items: z.array(z.any()).default([]),
});

export const upsertMenu = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => menuInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: row, error } = await context.supabase
      .from("menus").upsert(data, { onConflict: "location" }).select().single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "update", entityType: "menu", entityId: row.id,
      summary: `Saved menu ${data.location}`,
    });
    return row;
  });

/* ---------------- Banners ---------------- */

export const listBanners = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("banners").select("*")
      .is("deleted_at", null)
      .order("placement").order("position");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const bannerInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1),
  subtitle: z.string().nullish(),
  image_url: z.string().nullish(),
  cta_label: z.string().nullish(),
  target_url: z.string().nullish(),
  placement: z.string().min(1),
  start_at: z.string().nullish(),
  end_at: z.string().nullish(),
  position: z.number().int().default(0),
  enabled: z.boolean().default(true),
});

export const upsertBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => bannerInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: row, error } = await context.supabase
      .from("banners").upsert(data).select().single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "banner", entityId: row.id,
      summary: `Saved banner ${data.title}`,
    });
    return row;
  });

export const deleteBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("banners").update({ deleted_at: new Date().toISOString() }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "banner", entityId: data.id,
      summary: `Deleted banner ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Media library ---------------- */

export const listMediaAssets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("media_assets").select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const deleteMediaAsset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("media_assets").update({ deleted_at: new Date().toISOString() }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "media_asset", entityId: data.id,
      summary: `Deleted media asset ${data.id}`,
    });
    return { ok: true };
  });