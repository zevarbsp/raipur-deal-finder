import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("is_admin", { _uid: context.userId });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden");
}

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