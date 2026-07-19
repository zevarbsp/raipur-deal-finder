/**
 * Shared admin audit helper. Use inside a server function AFTER assertAdmin.
 * Never call from client code.
 */
export type LogActivityInput = {
  supabase: any;
  actorId: string;
  action: "create" | "update" | "delete" | "publish" | "unpublish" | "approve" | "reject" | "assign" | "login" | "export" | "import" | string;
  entityType: string;
  entityId?: string | null;
  summary?: string;
  diff?: Record<string, unknown> | null;
  userAgent?: string | null;
};

export async function logActivity({
  supabase, actorId, action, entityType, entityId, summary, diff, userAgent,
}: LogActivityInput) {
  try {
    await supabase.from("admin_activity_logs").insert({
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId ?? null,
      summary: summary ?? `${action} ${entityType}`,
      diff: diff ?? null,
      user_agent: userAgent ?? null,
    });
  } catch {
    // Never fail the primary operation because of audit logging.
  }
}

export async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("is_admin", { _uid: context.userId });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden");
}