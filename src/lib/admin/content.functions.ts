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
      supabase: context.supabase,
      actorId: context.userId,
      action: "update",
      entityType: "merchant",
      entityId: id,
      summary: `Updated merchant ${id}`,
      diff: patch,
    });
    return { ok: true };
  });

export const deleteMerchant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("merchants")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "merchant",
      entityId: data.id,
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
  vertical: z.enum([
    "shops",
    "restaurants",
    "services",
    "property",
    "rentals",
    "marketplace",
    "jobs",
    "events",
  ]),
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
      .from("categories")
      .upsert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "category",
      entityId: row.id,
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
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "category",
      entityId: data.id,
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
      .from("areas")
      .select("*")
      .order("city")
      .order("sort_order");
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
      .from("areas")
      .upsert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "area",
      entityId: row.id,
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
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "area",
      entityId: data.id,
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
      .from("reviews")
      .update({ is_approved: data.approve })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: data.approve ? "approve" : "reject",
      entityType: "review",
      entityId: data.id,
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
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "review",
      entityId: data.id,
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
      context.supabase
        .from("profiles")
        .select("id, full_name, phone, avatar_url, city, created_at")
        .order("created_at", { ascending: false })
        .limit(1000),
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
  "customer",
  "vendor_owner",
  "vendor_staff",
  "super_admin",
  "city_admin",
  "moderator",
  "content_manager",
  "marketing_manager",
  "seo_manager",
  "vendor_manager",
  "support",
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
      const { error } = await context.supabase
        .from("user_roles")
        .insert({ user_id: data.userId, role: data.role as any });
      if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    } else {
      const { error } = await context.supabase
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", data.role as any);
      if (error) throw new Error(error.message);
    }
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "assign",
      entityType: "user_role",
      entityId: data.userId,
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
      .select(
        "id, name, slug, vertical, status, is_published, is_verified, plan_id, plan_expires_at, owner_user_id, rating_avg, rating_count, created_at, plan:subscription_plans(name)",
      )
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
    const { error } = await context.supabase
      .from("merchants")
      .update({ is_verified: data.verified })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: data.verified ? "approve" : "reject",
      entityType: "merchant",
      entityId: data.id,
      summary: `${data.verified ? "Verified" : "Unverified"} merchant ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Merchants: extended admin actions ---------------- */

const VERTICAL_ENUM = [
  "shops", "restaurants", "services", "jobs", "events",
  "property", "rentals", "buy_sell", "offers", "marketplace", "classifieds",
] as const;

export const listMerchantsByVertical = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { vertical: string }) => {
    if (!VERTICAL_ENUM.includes(v.vertical as any)) throw new Error("Invalid vertical");
    return v;
  })
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: rows, error } = await context.supabase
      .from("merchants")
      .select(
        "id, slug, name, vertical, status, is_published, is_verified, is_demo, facets, city, cover_image_url, logo_url, rating_avg, rating_count, owner_user_id, category_id, created_at, updated_at, category:categories(name), area:areas(name)",
      )
      .eq("vertical", data.vertical as any)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(2000);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

const bulkMerchantAction = z.object({
  ids: z.array(z.string().uuid()).min(1).max(500),
  action: z.enum([
    "approve", "reject", "suspend", "verify", "unverify",
    "publish", "unpublish", "feature", "unfeature", "delete",
  ]),
});

export const bulkUpdateMerchants = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => bulkMerchantAction.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { ids, action } = data;
    const patch: Record<string, unknown> = {};
    if (action === "approve") { patch.status = "approved"; }
    else if (action === "reject") { patch.status = "rejected"; patch.is_published = false; }
    else if (action === "suspend") { patch.status = "suspended"; patch.is_published = false; }
    else if (action === "verify") patch.is_verified = true;
    else if (action === "unverify") patch.is_verified = false;
    else if (action === "publish") patch.is_published = true;
    else if (action === "unpublish") patch.is_published = false;
    else if (action === "delete") patch.deleted_at = new Date().toISOString();

    if (action === "feature" || action === "unfeature") {
      // Featured flag lives in facets JSON.
      const { data: rows, error: rErr } = await context.supabase
        .from("merchants").select("id, facets").in("id", ids);
      if (rErr) throw new Error(rErr.message);
      for (const row of rows ?? []) {
        const existing = (row.facets && typeof row.facets === "object" ? row.facets : {}) as Record<string, unknown>;
        const facets = { ...existing, featured: action === "feature" };
        const { error } = await context.supabase.from("merchants").update({ facets }).eq("id", row.id);
        if (error) throw new Error(error.message);
      }
    } else {
      const { error } = await context.supabase.from("merchants").update(patch as any).in("id", ids);
      if (error) throw new Error(error.message);
    }
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action, entityType: "merchant",
      summary: `${action} on ${ids.length} merchant(s)`,
      diff: { ids, action },
    });
    return { ok: true, count: ids.length };
  });

export const changeMerchantCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string; categoryId: string | null }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("merchants").update({ category_id: data.categoryId }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "update", entityType: "merchant", entityId: data.id,
      summary: `Changed category for ${data.id}`,
      diff: { category_id: data.categoryId },
    });
    return { ok: true };
  });

export const changeMerchantOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string; ownerUserId: string | null }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("merchants").update({ owner_user_id: data.ownerUserId }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "assign", entityType: "merchant", entityId: data.id,
      summary: `Reassigned owner for ${data.id}`,
      diff: { owner_user_id: data.ownerUserId },
    });
    return { ok: true };
  });

/* ---------------- Listings (jobs, events, products, etc.) ---------------- */

const LISTING_TYPE_ENUM = [
  "product", "service", "property", "rental", "classified", "job", "event", "menu_item",
] as const;

export const listListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { type?: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    let q = context.supabase
      .from("listings")
      .select(
        "id, slug, title, type, status, is_published, is_featured, is_demo, price, currency, cover_image_url, rating_avg, rating_count, view_count, created_at, updated_at, merchant:merchants(id, name, slug), category:categories(name), area:areas(name)",
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(2000);
    if (data.type) {
      if (!LISTING_TYPE_ENUM.includes(data.type as any)) throw new Error("Invalid listing type");
      q = q.eq("type", data.type as any);
    }
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

const bulkListingAction = z.object({
  ids: z.array(z.string().uuid()).min(1).max(500),
  action: z.enum([
    "approve", "reject", "publish", "unpublish",
    "feature", "unfeature", "delete", "expire",
  ]),
});

export const bulkUpdateListings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => bulkListingAction.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const patch: Record<string, unknown> = {};
    const { ids, action } = data;
    if (action === "approve") patch.status = "approved";
    else if (action === "reject") { patch.status = "rejected"; patch.is_published = false; }
    else if (action === "publish") patch.is_published = true;
    else if (action === "unpublish" || action === "expire") patch.is_published = false;
    else if (action === "feature") patch.is_featured = true;
    else if (action === "unfeature") patch.is_featured = false;
    else if (action === "delete") patch.deleted_at = new Date().toISOString();
    const { error } = await context.supabase.from("listings").update(patch as any).in("id", ids);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action, entityType: "listing",
      summary: `${action} on ${ids.length} listing(s)`,
      diff: { ids, action },
    });
    return { ok: true, count: ids.length };
  });

const listingUpdate = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).optional(),
  summary: z.string().nullish(),
  description: z.string().nullish(),
  price: z.number().nullish(),
  status: z.enum(["pending", "approved", "rejected", "suspended"]).optional(),
  is_published: z.boolean().optional(),
  is_featured: z.boolean().optional(),
});

export const updateListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => listingUpdate.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { id, ...patch } = data;
    const { error } = await context.supabase.from("listings").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "update", entityType: "listing", entityId: id,
      summary: `Updated listing ${id}`, diff: patch,
    });
    return { ok: true };
  });

export const deleteListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("listings").update({ deleted_at: new Date().toISOString() }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "listing", entityId: data.id,
      summary: `Soft-deleted listing ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Homepage sections ---------------- */

export const listHomepageSections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("homepage_sections")
      .select("*")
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
  layout: z.enum(["hero", "grid", "carousel", "list", "banner", "cta"]),
  source: z.enum(["auto", "manual", "query"]),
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
      .from("homepage_sections")
      .upsert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "homepage_section",
      entityId: row.id,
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
      .from("homepage_sections")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "homepage_section",
      entityId: data.id,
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
        .from("homepage_sections")
        .update({ position: it.position })
        .eq("id", it.id);
      if (error) throw new Error(error.message);
    }
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "update",
      entityType: "homepage_section",
      summary: `Reordered ${data.order.length} homepage sections`,
    });
    return { ok: true };
  });

/* ---------------- Menus ---------------- */

export const listMenus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase.from("menus").select("*").order("location");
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
      .from("menus")
      .upsert(data, { onConflict: "location" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "update",
      entityType: "menu",
      entityId: row.id,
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
      .from("banners")
      .select("*")
      .is("deleted_at", null)
      .order("placement")
      .order("position");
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
      .from("banners")
      .upsert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "banner",
      entityId: row.id,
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
      .from("banners")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "banner",
      entityId: data.id,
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
      .from("media_assets")
      .select("*")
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
      .from("media_assets")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "media_asset",
      entityId: data.id,
      summary: `Deleted media asset ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Offers ---------------- */

export const listOffers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("offers")
      .select(
        "id, title, description, discount, terms, image_url, starts_at, ends_at, featured, enabled, merchant_id, created_at, merchant:merchants(name)",
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const offerInput = z.object({
  id: z.string().uuid().optional(),
  merchant_id: z.string().uuid().nullish(),
  title: z.string().min(1),
  description: z.string().nullish(),
  discount: z.string().nullish(),
  terms: z.string().nullish(),
  image_url: z.string().nullish(),
  starts_at: z.string().nullish(),
  ends_at: z.string().nullish(),
  featured: z.boolean().default(false),
  enabled: z.boolean().default(true),
});

export const upsertOffer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => offerInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: row, error } = await context.supabase
      .from("offers")
      .upsert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "offer",
      entityId: row.id,
      summary: `Saved offer ${data.title}`,
    });
    return row;
  });

export const deleteOffer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("offers")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "offer",
      entityId: data.id,
      summary: `Deleted offer ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Coupons ---------------- */

export const listCoupons = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("coupons")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const couponInput = z.object({
  id: z.string().uuid().optional(),
  code: z
    .string()
    .min(2)
    .transform((s) => s.toUpperCase().trim()),
  discount_type: z.enum(["percent", "flat"]),
  discount_value: z.number().nonnegative(),
  min_order: z.number().nonnegative().nullish(),
  usage_limit: z.number().int().nonnegative().nullish(),
  starts_at: z.string().nullish(),
  expires_at: z.string().nullish(),
  scope: z.any().nullish(),
  enabled: z.boolean().default(true),
});

export const upsertCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => couponInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: row, error } = await context.supabase
      .from("coupons")
      .upsert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "coupon",
      entityId: row.id,
      summary: `Saved coupon ${data.code}`,
    });
    return row;
  });

export const deleteCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("coupons")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "coupon",
      entityId: data.id,
      summary: `Deleted coupon ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Blog ---------------- */

export const listBlogPostsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("blog_posts")
      .select(
        "id, slug, title, excerpt, cover_image_url, author_name, category, tags, is_published, published_at, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const blogInput = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "lowercase, digits, hyphens only"),
  title: z.string().min(1),
  excerpt: z.string().nullish(),
  body: z.string().nullish(),
  cover_image_url: z.string().nullish(),
  author_name: z.string().nullish(),
  category: z.string().nullish(),
  tags: z.array(z.string()).nullish(),
  is_published: z.boolean().default(false),
  published_at: z.string().nullish(),
});

export const upsertBlogPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => blogInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const payload: any = { ...data };
    if (payload.is_published && !payload.published_at)
      payload.published_at = new Date().toISOString();
    const { data: row, error } = await context.supabase
      .from("blog_posts")
      .upsert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "blog_post",
      entityId: row.id,
      summary: `Saved blog post ${data.title}`,
    });
    return row;
  });

export const deleteBlogPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("blog_posts").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "blog_post",
      entityId: data.id,
      summary: `Deleted blog post ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- Notifications ---------------- */

export const listRecentNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .select("id, user_id, kind, title, body, url, read_at, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const broadcastInput = z.object({
  kind: z.string().min(1).default("broadcast"),
  title: z.string().min(1),
  body: z.string().min(1),
  url: z.string().nullish(),
  audience: z.enum(["all", "vendors", "customers"]).default("all"),
});

export const broadcastNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => broadcastInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let userIds: string[] = [];
    if (data.audience === "all") {
      const { data: rows, error } = await supabaseAdmin.from("profiles").select("id");
      if (error) throw new Error(error.message);
      userIds = (rows ?? []).map((r: any) => r.id);
    } else {
      const role = data.audience === "vendors" ? "vendor_owner" : "customer";
      const { data: rows, error } = await supabaseAdmin
        .from("user_roles")
        .select("user_id")
        .eq("role", role);
      if (error) throw new Error(error.message);
      userIds = Array.from(new Set((rows ?? []).map((r: any) => r.user_id)));
    }

    if (userIds.length === 0) {
      await logActivity({
        supabase: context.supabase,
        actorId: context.userId,
        action: "create",
        entityType: "notification_broadcast",
        summary: `Broadcast "${data.title}" reached 0 users`,
      });
      return { ok: true, count: 0 };
    }

    const rows = userIds.map((uid) => ({
      user_id: uid,
      kind: data.kind,
      title: data.title,
      body: data.body,
      url: data.url ?? null,
    }));

    // batch inserts to keep payloads small
    const BATCH = 500;
    for (let i = 0; i < rows.length; i += BATCH) {
      const { error } = await supabaseAdmin.from("notifications").insert(rows.slice(i, i + BATCH));
      if (error) throw new Error(error.message);
    }

    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "create",
      entityType: "notification_broadcast",
      summary: `Broadcast "${data.title}" → ${rows.length} users (${data.audience})`,
      diff: { audience: data.audience, count: rows.length },
    });
    return { ok: true, count: rows.length };
  });

export const deleteNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("notifications").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase,
      actorId: context.userId,
      action: "delete",
      entityType: "notification",
      entityId: data.id,
      summary: `Deleted notification ${data.id}`,
    });
    return { ok: true };
  });

/* ---------------- AI Prompts ---------------- */

export const listAiPrompts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("ai_prompts")
      .select("id, key, version, content, notes, active, created_at")
      .order("key", { ascending: true })
      .order("version", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const aiPromptInput = z.object({
  id: z.string().uuid().optional(),
  key: z.string().min(1),
  version: z.number().int().positive().default(1),
  content: z.string().min(1),
  notes: z.string().nullish(),
  active: z.boolean().default(false),
});

export const upsertAiPrompt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => aiPromptInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const payload: any = { ...data, created_by: context.userId };
    const { data: row, error } = await context.supabase
      .from("ai_prompts").upsert(payload).select().single();
    if (error) throw new Error(error.message);
    if (data.active) {
      await context.supabase.from("ai_prompts")
        .update({ active: false }).eq("key", data.key).neq("id", row.id);
    }
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "ai_prompt", entityId: row.id,
      summary: `Saved prompt ${data.key} v${data.version}`,
    });
    return row;
  });

export const deleteAiPrompt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("ai_prompts").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "ai_prompt", entityId: data.id,
      summary: `Deleted prompt ${data.id}`,
    });
    return { ok: true };
  });

export const listAiConversationLogs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("ai_conversation_logs")
      .select("id, session_id, user_id, mode, query, response, tokens_in, tokens_out, latency_ms, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/* ---------------- Search Manager ---------------- */

export const listSynonyms = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("search_synonyms").select("*").order("term").limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const synonymInput = z.object({
  id: z.string().uuid().optional(),
  term: z.string().min(1).transform((s) => s.toLowerCase().trim()),
  synonyms: z.array(z.string()).default([]),
});

export const upsertSynonym = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => synonymInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: row, error } = await context.supabase
      .from("search_synonyms").upsert(data).select().single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "search_synonym", entityId: row.id,
      summary: `Saved synonym ${data.term}`,
    });
    return row;
  });

export const deleteSynonym = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("search_synonyms").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "search_synonym", entityId: data.id,
    });
    return { ok: true };
  });

export const listBlockedTerms = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("search_blocked_terms").select("*").order("term").limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const addBlockedTerm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { term: string }) => z.object({ term: z.string().min(1) }).parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const term = data.term.toLowerCase().trim();
    const { data: row, error } = await context.supabase
      .from("search_blocked_terms").insert({ term }).select().single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "create", entityType: "search_blocked_term", entityId: row.id,
      summary: `Blocked term "${term}"`,
    });
    return row;
  });

export const deleteBlockedTerm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("search_blocked_terms").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "search_blocked_term", entityId: data.id,
    });
    return { ok: true };
  });

export const listPopularSearches = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("popular_searches").select("*")
      .order("hits", { ascending: false }).limit(200);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/* ---------------- SEO / Redirects ---------------- */

export const listRedirects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("redirects").select("*").order("from_path").limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const redirectInput = z.object({
  id: z.string().uuid().optional(),
  from_path: z.string().min(1).regex(/^\//, "must start with /"),
  to_path: z.string().min(1),
  status_code: z.number().int().default(301),
  enabled: z.boolean().default(true),
});

export const upsertRedirect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => redirectInput.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: row, error } = await context.supabase
      .from("redirects").upsert(data).select().single();
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.id ? "update" : "create",
      entityType: "redirect", entityId: row.id,
      summary: `Redirect ${data.from_path} → ${data.to_path}`,
    });
    return row;
  });

export const deleteRedirect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("redirects").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "redirect", entityId: data.id,
    });
    return { ok: true };
  });
