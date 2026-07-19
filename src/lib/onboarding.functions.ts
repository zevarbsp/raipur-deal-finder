import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  DEFAULT_CITY,
  STEP_KEYS,
  VERTICALS,
  getVerticalConfig,
  stepsFor,
  type Vertical,
} from "./onboarding/config";
import type {
  Application,
  DocumentRow,
  OnboardingPayload,
  PlanRow,
} from "./onboarding/types";
import {
  MERCHANT_MEDIA_BUCKET,
  MERCHANT_MEDIA_SIGNED_TTL,
  slugify,
} from "./shops";

const VerticalEnum = z.enum(
  VERTICALS.map((v) => v.vertical) as [Vertical, ...Vertical[]],
);

// ---------------------------------------------------------------------------
// Draft lifecycle
// ---------------------------------------------------------------------------

export const startApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        vertical: VerticalEnum,
        category_id: z.string().uuid(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: cat, error: catErr } = await supabase
      .from("categories")
      .select("id, slug, name, vertical")
      .eq("id", data.category_id)
      .maybeSingle();
    if (catErr) throw new Error(catErr.message);
    if (!cat) throw new Error("Category not found");
    if (cat.vertical !== data.vertical) {
      throw new Error("Category does not match the chosen business type");
    }

    const payload: OnboardingPayload = {
      category: {
        vertical: data.vertical,
        category_id: cat.id,
        category_slug: cat.slug,
        category_name: cat.name,
      },
    };

    const { data: row, error } = await supabase
      .from("vendor_applications")
      .insert({
        owner_user_id: userId,
        vertical: data.vertical,
        category_id: cat.id,
        status: "draft",
        current_step: 1,
        payload: payload as never,
      } as never)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const getMyApplication = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }): Promise<Application | null> => {
    const { data: row, error } = await context.supabase
      .from("vendor_applications")
      .select("*")
      .eq("id", data.id)
      .eq("owner_user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) return null;
    return { ...row, payload: (row.payload ?? {}) as OnboardingPayload };
  });

export const listMyApplications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("vendor_applications")
      .select("id, vertical, status, current_step, submitted_at, updated_at, payload, admin_notes")
      .eq("owner_user_id", context.userId)
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      ...r,
      payload: (r.payload ?? {}) as OnboardingPayload,
    }));
  });

// Merge a partial payload patch into the application and optionally advance step.
export const updateDraftStep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        patch: z.record(z.string(), z.unknown()),
        current_step: z.number().int().min(0).max(20).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: existing, error: exErr } = await supabase
      .from("vendor_applications")
      .select("id, payload, status")
      .eq("id", data.id)
      .eq("owner_user_id", userId)
      .maybeSingle();
    if (exErr) throw new Error(exErr.message);
    if (!existing) throw new Error("Application not found");
    if (existing.status !== "draft" && existing.status !== "rejected") {
      throw new Error("This application is no longer editable");
    }

    const merged: OnboardingPayload = {
      ...(existing.payload as OnboardingPayload),
      ...(data.patch as OnboardingPayload),
    };

    const update: Record<string, unknown> = { payload: merged };
    if (typeof data.current_step === "number") {
      update.current_step = data.current_step;
    }
    // If a rejected app is edited, flip it back to draft so it isn't stuck.
    if (existing.status === "rejected") update.status = "draft";

    const { error } = await supabase
      .from("vendor_applications")
      .update(update as never)
      .eq("id", data.id)
      .eq("owner_user_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const submitApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: app, error: exErr } = await supabase
      .from("vendor_applications")
      .select("id, vertical, payload, status")
      .eq("id", data.id)
      .eq("owner_user_id", userId)
      .maybeSingle();
    if (exErr) throw new Error(exErr.message);
    if (!app) throw new Error("Application not found");
    if (app.status !== "draft" && app.status !== "rejected") {
      throw new Error("Application already submitted");
    }

    const p = (app.payload ?? {}) as OnboardingPayload;
    const cfg = getVerticalConfig(app.vertical as Vertical);
    const required: string[] = [];
    if (!p.business?.name) required.push("Business details");
    if (!p.owner?.full_name || !p.owner?.phone_e164) required.push("Owner details");
    if (!p.address?.line1 || !p.address?.pincode) required.push("Address");
    if (!p.location?.lat || !p.location?.lng) required.push("Map location");
    if (cfg.hasHours && !p.hours) required.push("Working hours");
    if (!p.plan_slug) required.push("Subscription plan");
    if (required.length) {
      throw new Error(`Please complete: ${required.join(", ")}`);
    }

    const { error } = await supabase
      .from("vendor_applications")
      .update({
        status: "submitted",
        submitted_at: new Date().toISOString(),
        current_step: STEP_KEYS.length,
      })
      .eq("id", data.id)
      .eq("owner_user_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

export const getOnboardingRefs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ vertical: VerticalEnum.optional() }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const [catQ, areaQ, planQ] = await Promise.all([
      data.vertical
        ? supabase
            .from("categories")
            .select("id, slug, name, vertical")
            .eq("vertical", data.vertical)
            .eq("is_active", true)
            .order("sort_order")
        : supabase
            .from("categories")
            .select("id, slug, name, vertical")
            .eq("is_active", true)
            .order("sort_order"),
      supabase
        .from("areas")
        .select("id, slug, name")
        .eq("is_active", true)
        .order("sort_order"),
      supabase
        .from("subscription_plans")
        .select("*")
        .eq("is_active", true)
        .order("sort"),
    ]);
    if (catQ.error) throw new Error(catQ.error.message);
    if (areaQ.error) throw new Error(areaQ.error.message);
    if (planQ.error) throw new Error(planQ.error.message);
    return {
      categories: catQ.data ?? [],
      areas: areaQ.data ?? [],
      plans: (planQ.data ?? []) as PlanRow[],
    };
  });

// ---------------------------------------------------------------------------
// Gallery uploads — signed upload URLs into merchant-media
// ---------------------------------------------------------------------------

export const signGalleryUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        application_id: z.string().uuid(),
        filename: z.string().min(1).max(120),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const safe = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
    const key = `${userId}/${data.application_id}/gallery/${Date.now()}-${safe}`;
    const { data: signed, error } = await supabase.storage
      .from(MERCHANT_MEDIA_BUCKET)
      .createSignedUploadUrl(key);
    if (error || !signed) throw new Error(error?.message ?? "Failed to sign upload");
    return { path: key, token: signed.token, signedUrl: signed.signedUrl };
  });

export const registerGalleryUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        application_id: z.string().uuid(),
        path: z.string().min(1).max(240),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (!data.path.startsWith(`${userId}/`)) throw new Error("Invalid path");
    const { data: signed, error } = await supabase.storage
      .from(MERCHANT_MEDIA_BUCKET)
      .createSignedUrl(data.path, MERCHANT_MEDIA_SIGNED_TTL);
    if (error || !signed?.signedUrl) throw new Error(error?.message ?? "Failed to sign URL");
    return { path: data.path, url: signed.signedUrl };
  });

// ---------------------------------------------------------------------------
// Documents — private bucket "vendor-docs"
// ---------------------------------------------------------------------------

const DOC_BUCKET = "vendor-docs";

export const signDocUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        application_id: z.string().uuid(),
        kind: z.string().min(1),
        filename: z.string().min(1).max(120),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const safe = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
    const key = `${userId}/${data.application_id}/${data.kind}/${Date.now()}-${safe}`;
    const { data: signed, error } = await supabase.storage
      .from(DOC_BUCKET)
      .createSignedUploadUrl(key);
    if (error || !signed) throw new Error(error?.message ?? "Failed to sign upload");
    return { path: key, token: signed.token, signedUrl: signed.signedUrl };
  });

export const upsertDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        application_id: z.string().uuid(),
        kind: z.enum([
          "gst",
          "pan",
          "aadhaar",
          "license",
          "fssai",
          "rera",
          "trade_license",
          "other",
        ]),
        number: z.string().trim().max(64).optional().or(z.literal("")),
        file_path: z.string().trim().max(240).optional().or(z.literal("")),
        mime: z.string().trim().max(80).optional().or(z.literal("")),
        size_bytes: z.number().int().min(0).max(50_000_000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Confirm ownership of the parent application
    const { data: app, error: aErr } = await supabase
      .from("vendor_applications")
      .select("id")
      .eq("id", data.application_id)
      .eq("owner_user_id", userId)
      .maybeSingle();
    if (aErr) throw new Error(aErr.message);
    if (!app) throw new Error("Application not found");

    if (data.file_path && !data.file_path.startsWith(`${userId}/`)) {
      throw new Error("Invalid file path");
    }

    // upsert-by-kind — one row per doc kind per application
    const { data: existing } = await supabase
      .from("vendor_documents")
      .select("id")
      .eq("application_id", data.application_id)
      .eq("kind", data.kind)
      .maybeSingle();

    const patch = {
      application_id: data.application_id,
      kind: data.kind,
      number: data.number || null,
      file_path: data.file_path || null,
      mime: data.mime || null,
      size_bytes: data.size_bytes ?? null,
    };

    if (existing) {
      const { error } = await supabase
        .from("vendor_documents")
        .update(patch)
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
      return { id: existing.id };
    } else {
      const { data: row, error } = await supabase
        .from("vendor_documents")
        .insert(patch)
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return { id: row.id };
    }
  });

export const listMyDocuments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ application_id: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }): Promise<DocumentRow[]> => {
    const { data: rows, error } = await context.supabase
      .from("vendor_documents")
      .select("*")
      .eq("application_id", data.application_id);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

// ---------------------------------------------------------------------------
// Admin: applications queue + approve/reject
// ---------------------------------------------------------------------------

type AuthedSupabase = Parameters<
  Parameters<typeof createServerFn>[0] extends never ? never : never
> extends never
  ? never
  : never;

// Narrow helper: we only call `.rpc()` here, so accept anything that satisfies that shape.
type RpcCapable = {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown }>;
};

async function requireAdmin(supabase: RpcCapable, userId: string) {
  const [{ data: a }, { data: b }] = await Promise.all([
    supabase.rpc("has_role", { _user_id: userId, _role: "super_admin" }),
    supabase.rpc("has_role", { _user_id: userId, _role: "city_admin" }),
  ]);
  if (!a && !b) throw new Error("Forbidden");
}

export const adminListApplications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        status: z
          .enum(["draft", "submitted", "in_review", "approved", "rejected"])
          .optional(),
      })
      .parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    let q = context.supabase
      .from("vendor_applications")
      .select(
        "id, vertical, status, submitted_at, updated_at, current_step, payload, owner_user_id",
      )
      .order("submitted_at", { ascending: false, nullsFirst: false })
      .limit(100);
    if (data.status) q = q.eq("status", data.status);
    else q = q.in("status", ["submitted", "in_review"]);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []).map((r) => ({
      ...r,
      payload: (r.payload ?? {}) as OnboardingPayload,
    }));
  });

export const adminGetApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { data: app, error } = await context.supabase
      .from("vendor_applications")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!app) throw new Error("Application not found");

    const { data: docs, error: dErr } = await context.supabase
      .from("vendor_documents")
      .select("*")
      .eq("application_id", data.id);
    if (dErr) throw new Error(dErr.message);

    // Sign private-doc URLs for admin preview
    const signedDocs = await Promise.all(
      (docs ?? []).map(async (d) => {
        if (!d.file_path) return { ...d, signed_url: null as string | null };
        const { data: s } = await context.supabase.storage
          .from(DOC_BUCKET)
          .createSignedUrl(d.file_path, 60 * 15);
        return { ...d, signed_url: s?.signedUrl ?? null };
      }),
    );

    return {
      application: { ...app, payload: (app.payload ?? {}) as OnboardingPayload },
      documents: signedDocs,
    };
  });

export const adminReviewApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        decision: z.enum(["approved", "rejected", "in_review"]),
        notes: z.string().trim().max(2000).optional().or(z.literal("")),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { supabase, userId } = context;

    const { data: app, error } = await supabase
      .from("vendor_applications")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!app) throw new Error("Application not found");

    let merchantId: string | null = app.merchant_id;

    if (data.decision === "approved") {
      const p = (app.payload ?? {}) as OnboardingPayload;
      if (!p.business?.name || !p.address?.line1 || !p.location?.lat) {
        throw new Error("Application is missing required fields for approval");
      }

      // Look up plan id from slug (may be null if plan_slug unknown)
      let planId: string | null = null;
      if (p.plan_slug) {
        const { data: plan } = await supabase
          .from("subscription_plans")
          .select("id, duration_days")
          .eq("slug", p.plan_slug)
          .maybeSingle();
        if (plan) planId = plan.id;
      }

      // Build a merchants row from the payload
      const base = slugify(p.business.name);
      const suffix = Math.random().toString(36).slice(2, 6);
      const slug = `${base}-${suffix}`;

      // Compose facets: keep vertical-specific + hours + gallery paths
      const facets: Record<string, unknown> = {
        ...(p.business.facets ?? {}),
      };
      if (p.hours) facets.hours = p.hours;
      if (p.gallery?.length) facets.gallery = p.gallery;
      if (p.owner) facets.owner = { name: p.owner.full_name, designation: p.owner.designation };

      const merchantInsert = {
        slug,
        name: p.business.name,
        tagline: p.business.tagline || null,
        description: p.business.description || null,
        vertical: app.vertical,
        category_id: app.category_id,
        area_id: p.address.area_id,
        city: p.address.city || DEFAULT_CITY,
        address: [p.address.line1, p.address.line2, p.address.pincode]
          .filter(Boolean)
          .join(", "),
        phone_e164: p.owner?.phone_e164 || null,
        whatsapp_e164: p.owner?.whatsapp_e164 || null,
        email: p.owner?.email || null,
        cover_image_url: p.gallery?.[0]?.url ?? null,
        lat: p.location.lat,
        lng: p.location.lng,
        status: "approved" as const,
        is_published: true,
        is_verified: true,
        owner_user_id: app.owner_user_id,
        facets,
        plan_id: planId,
        plan_started_at: new Date().toISOString(),
      };

      const { data: m, error: mErr } = await supabase
        .from("merchants")
        .insert(merchantInsert as never)
        .select("id")
        .single();
      if (mErr) throw new Error(mErr.message);
      merchantId = m.id;
    }

    const { error: upErr } = await supabase
      .from("vendor_applications")
      .update({
        status: data.decision,
        reviewed_at: new Date().toISOString(),
        reviewed_by: userId,
        admin_notes: data.notes || null,
        merchant_id: merchantId,
      })
      .eq("id", data.id);
    if (upErr) throw new Error(upErr.message);

    return { ok: true, merchant_id: merchantId };
  });