import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin, logActivity } from "./audit";

export const checkIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.rpc("is_admin", { _uid: context.userId });
    return { isAdmin: Boolean(data) };
  });

export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const supabase = context.supabase;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const iso = startOfToday.toISOString();

    const [merchants, pendingMerchants, listings, reviews, pendingReviews, applications, users, aiToday, activityToday] =
      await Promise.all([
        supabase.from("merchants").select("id", { count: "exact", head: true }),
        supabase.from("merchants").select("id", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("listings").select("id", { count: "exact", head: true }),
        supabase.from("reviews").select("id", { count: "exact", head: true }),
        supabase.from("reviews").select("id", { count: "exact", head: true }).eq("is_approved", false),
        supabase.from("vendor_applications").select("id", { count: "exact", head: true }).eq("status", "submitted"),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("ai_conversation_logs").select("id", { count: "exact", head: true }).gte("created_at", iso),
        supabase.from("admin_activity_logs").select("id", { count: "exact", head: true }).gte("created_at", iso),
      ]);

    return {
      merchants: merchants.count ?? 0,
      pendingMerchants: pendingMerchants.count ?? 0,
      listings: listings.count ?? 0,
      reviews: reviews.count ?? 0,
      pendingReviews: pendingReviews.count ?? 0,
      pendingApplications: applications.count ?? 0,
      users: users.count ?? 0,
      aiSearchesToday: aiToday.count ?? 0,
      adminActionsToday: activityToday.count ?? 0,
    };
  });

export const getGrowthChart = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data } = await context.supabase
      .from("merchants")
      .select("created_at")
      .order("created_at", { ascending: true })
      .limit(5000);
    const buckets = new Map<string, number>();
    (data ?? []).forEach((r: any) => {
      const d = new Date(r.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    });
    return Array.from(buckets.entries()).map(([month, count]) => ({ month, count }));
  });

export const getTopAreas = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data } = await context.supabase
      .from("merchants")
      .select("area_id, areas(name)")
      .not("area_id", "is", null)
      .limit(2000);
    const counts = new Map<string, number>();
    (data ?? []).forEach((m: any) => {
      const name = m.areas?.name ?? "Unknown";
      counts.set(name, (counts.get(name) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  });

export const getRecentActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data } = await context.supabase
      .from("admin_activity_logs")
      .select("id, action, entity_type, entity_id, summary, created_at, actor_id")
      .order("created_at", { ascending: false })
      .limit(20);
    return data ?? [];
  });

export const listActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { limit?: number } | undefined) => v ?? {})
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: rows } = await context.supabase
      .from("admin_activity_logs")
      .select("id, actor_id, action, entity_type, entity_id, summary, diff, user_agent, created_at")
      .order("created_at", { ascending: false })
      .limit(data.limit ?? 100);
    return rows ?? [];
  });

export const listSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("site_settings")
      .select("*")
      .order("key");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const upsertSchema = z.object({
  key: z.string().min(1),
  value: z.record(z.string(), z.any()),
});

export const upsertSetting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => upsertSchema.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("site_settings")
      .upsert({ key: data.key, value: data.value, updated_by: context.userId });
    if (error) throw new Error(error.message);
    await context.supabase.from("admin_activity_logs").insert({
      actor_id: context.userId,
      action: "update",
      entity_type: "site_settings",
      entity_id: data.key,
      summary: `Updated setting ${data.key}`,
    });
    return { ok: true };
  });

/* ---------------- Phase 5: Analytics ---------------- */

export const getAnalyticsOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const supabase = context.supabase;
    const now = new Date();
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (29 - i));
      d.setHours(0, 0, 0, 0);
      return d;
    });
    const from = days[0].toISOString();

    const [activityRes, aiRes, searchRes, topActions, topModes] = await Promise.all([
      supabase.from("admin_activity_logs").select("created_at").gte("created_at", from).limit(10000),
      supabase.from("ai_conversation_logs").select("created_at, tokens_in, tokens_out, latency_ms").gte("created_at", from).limit(10000),
      supabase.from("popular_searches").select("query, hits, last_searched_at").order("hits", { ascending: false }).limit(20),
      supabase.from("admin_activity_logs").select("action").gte("created_at", from).limit(10000),
      supabase.from("ai_conversation_logs").select("mode").gte("created_at", from).limit(10000),
    ]);

    const bucketByDay = (rows: any[] | null) => {
      const map = new Map<string, number>();
      days.forEach((d) => map.set(d.toISOString().slice(0, 10), 0));
      (rows ?? []).forEach((r) => {
        const k = new Date(r.created_at).toISOString().slice(0, 10);
        if (map.has(k)) map.set(k, (map.get(k) ?? 0) + 1);
      });
      return Array.from(map.entries()).map(([day, count]) => ({ day, count }));
    };
    const tally = (rows: any[] | null, key: string) => {
      const m = new Map<string, number>();
      (rows ?? []).forEach((r) => {
        const k = r[key] ?? "unknown";
        m.set(k, (m.get(k) ?? 0) + 1);
      });
      return Array.from(m.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8);
    };

    const aiRows = aiRes.data ?? [];
    const totalTokens = aiRows.reduce((s: number, r: any) => s + (r.tokens_in ?? 0) + (r.tokens_out ?? 0), 0);
    const avgLatency = aiRows.length
      ? Math.round(aiRows.reduce((s: number, r: any) => s + (r.latency_ms ?? 0), 0) / aiRows.length)
      : 0;

    return {
      activityByDay: bucketByDay(activityRes.data),
      aiByDay: bucketByDay(aiRes.data),
      topActions: tally(topActions.data, "action"),
      topModes: tally(topModes.data, "mode"),
      topSearches: searchRes.data ?? [],
      totals: {
        activity: activityRes.data?.length ?? 0,
        ai: aiRows.length,
        totalTokens,
        avgLatency,
      },
    };
  });

/* ---------------- Phase 5: Saved Views (Reports) ---------------- */

export const listSavedViews = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("saved_views")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const savedViewSchema = z.object({
  id: z.string().uuid().optional(),
  entity: z.string().min(1),
  name: z.string().min(1),
  filters: z.record(z.string(), z.any()).default({}),
  is_default: z.boolean().default(false),
});

export const upsertSavedView = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => savedViewSchema.parse(v))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const row = { ...data, user_id: context.userId };
    const { error } = data.id
      ? await context.supabase.from("saved_views").update(row).eq("id", data.id)
      : await context.supabase.from("saved_views").insert(row);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: data.id ? "update" : "create", entityType: "saved_view",
      entityId: data.id ?? null, summary: `Report ${data.name}`,
    });
    return { ok: true };
  });

export const deleteSavedView = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { id: string }) => v)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("saved_views").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: "saved_view", entityId: data.id,
    });
    return { ok: true };
  });

/* ---------------- Phase 5: Import / Export ---------------- */

export const listImportJobs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("import_jobs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const listExportJobs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("export_jobs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const EXPORT_ENTITIES = ["merchants", "listings", "reviews", "blog_posts", "categories", "areas", "offers", "coupons"] as const;

export const exportEntityCsv = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { entity: (typeof EXPORT_ENTITIES)[number] }) => {
    if (!EXPORT_ENTITIES.includes(v.entity)) throw new Error("Invalid entity");
    return v;
  })
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { data: rows, error } = await context.supabase.from(data.entity).select("*").limit(10000);
    if (error) throw new Error(error.message);
    const list = rows ?? [];
    const headers = list.length ? Object.keys(list[0]) : [];
    const esc = (v: any) => {
      if (v == null) return "";
      const s = typeof v === "object" ? JSON.stringify(v) : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [headers.join(","), ...list.map((r: any) => headers.map((h) => esc(r[h])).join(","))].join("\n");
    await context.supabase.from("export_jobs").insert({
      entity: data.entity, format: "csv", status: "completed",
      created_by: context.userId, finished_at: new Date().toISOString(),
    });
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "export", entityType: data.entity, summary: `Exported ${list.length} rows`,
    });
    return { filename: `${data.entity}-${Date.now()}.csv`, csv, rows: list.length };
  });

/* ---------------- Phase 5: Demo Data ---------------- */

const DEMO_TABLES = ["merchants", "listings"] as const;

export const getDemoStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const results = await Promise.all(
      DEMO_TABLES.map(async (t) => {
        const { count } = await context.supabase.from(t).select("id", { count: "exact", head: true }).eq("is_demo", true);
        return { table: t, count: count ?? 0 };
      }),
    );
    return results;
  });

export const purgeDemoData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: { table: (typeof DEMO_TABLES)[number] }) => {
    if (!DEMO_TABLES.includes(v.table)) throw new Error("Invalid table");
    return v;
  })
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error, count } = await context.supabase
      .from(data.table)
      .delete({ count: "exact" })
      .eq("is_demo", true);
    if (error) throw new Error(error.message);
    await logActivity({
      supabase: context.supabase, actorId: context.userId,
      action: "delete", entityType: data.table,
      summary: `Purged ${count ?? 0} demo rows from ${data.table}`,
    });
    return { ok: true, deleted: count ?? 0 };
  });