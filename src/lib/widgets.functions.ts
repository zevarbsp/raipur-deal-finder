import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type SidebarWidget = {
  id: string;
  key: string;
  title: string;
  subtitle: string | null;
  enabled: boolean;
  position: number;
  config: Record<string, unknown>;
};

function publicClient() {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
  return createClient<Database>(process.env.SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/** Public: enabled widgets, ordered. Max cap enforced client-side. */
export const listActiveWidgets = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = publicClient();
  const { data, error } = await supabase
    .from("sidebar_widgets")
    .select("id, key, title, subtitle, enabled, position, config")
    .eq("enabled", true)
    .order("position", { ascending: true })
    .limit(6);
  if (error) return [] as SidebarWidget[];
  return (data ?? []) as SidebarWidget[];
});

/** Admin: full list including disabled. */
export const listAllWidgets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "super_admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { data, error } = await context.supabase
      .from("sidebar_widgets")
      .select("id, key, title, subtitle, enabled, position, config")
      .order("position", { ascending: true });
    if (error) throw error;
    return (data ?? []) as SidebarWidget[];
  });

const updateSchema = z.object({
  id: z.string().uuid(),
  enabled: z.boolean().optional(),
  position: z.number().int().optional(),
});

export const updateWidget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => updateSchema.parse(v))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "super_admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const patch: Record<string, unknown> = {};
    if (data.enabled !== undefined) patch.enabled = data.enabled;
    if (data.position !== undefined) patch.position = data.position;
    const { error } = await context.supabase
      .from("sidebar_widgets")
      .update(patch)
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

const reorderSchema = z.object({
  order: z.array(z.string().uuid()).min(1).max(50),
});

export const reorderWidgets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => reorderSchema.parse(v))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "super_admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    await Promise.all(
      data.order.map((id, i) =>
        context.supabase
          .from("sidebar_widgets")
          .update({ position: (i + 1) * 10 })
          .eq("id", id),
      ),
    );
    return { ok: true };
  });