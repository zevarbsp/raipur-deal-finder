## Vendor Onboarding — Build Plan

Answers locked in: **Phone/SMS OTP · Google Maps managed connector · Plan selection only (no payments) · Private docs bucket, admin-only review**.

Building in 5 phases. Each phase ships end-to-end (DB → server fns → UI → states).

---

### Phase 1 — Foundation (DB + prerequisites)

1. **DB migration** — extend `merchants` where needed, add three new tables:
   - `vendor_applications` — the draft/submitted onboarding record. Columns: `id`, `owner_user_id`, `vertical`, `category_id`, `status` (`draft|submitted|in_review|approved|rejected`), `current_step` (int), `payload` (JSONB — snapshot of every step so users can resume), `merchant_id` (nullable — filled on approval), `submitted_at`, `reviewed_at`, `reviewed_by`, `admin_notes`, audit fields.
   - `vendor_documents` — `id`, `application_id`, `kind` (`gst|pan|aadhaar|license|other`), `number` (text, nullable), `file_path` (storage path), `mime`, `size_bytes`, `status`, audit fields.
   - `subscription_plans` — `id`, `slug`, `name`, `price_inr`, `duration_days`, `features` (JSONB), `is_active`, sort — seed **Free / Silver / Gold**.
   - Add `plan_id`, `plan_started_at`, `plan_expires_at` to `merchants`.
   - RLS: owner reads/writes own drafts; admins read/write all. GRANT + trigger guards (status changes admin-only).
   - Private storage bucket `vendor-docs` with per-owner path RLS.
2. **Connect Google Maps** (managed) + **wire Twilio for SMS OTP** — request `TWILIO_API_KEY` via `add_secret` once schema is in.
3. Configure Supabase phone auth (Twilio provider).

### Phase 2 — Wizard shell + progress + draft persistence

- New route: `/_authenticated/vendor/onboarding` (single route with step query param, e.g. `?step=business`).
- Shared components: `OnboardingLayout` (progress bar + step chips + Save-draft/Continue/Back), `StepShell`, `useApplicationDraft()` hook that autosaves `payload` to `vendor_applications` (debounced).
- Steps enum + config-driven order per vertical (some verticals skip Working Hours / Menu / etc.).
- Server fns: `startApplication`, `getMyDraft`, `updateDraftStep`, `submitApplication`.
- Entry: `/_authenticated/vendor/onboarding/start` → **Choose Category** step (Business, Restaurant, Service Provider, Property, Rental, Job Recruiter, Event Organizer).

### Phase 3 — Steps 1–6 (universal + map)

- **OTP verification step** — if user's `auth.users.phone` unverified, run phone OTP via `signInWithOtp({ phone })` + `verifyOtp`; else skip.
- **Business details** — per-vertical Zod schema (name/tagline/description + vertical-specific fields via JSONB facets).
- **Owner details** — name, designation, contact phone/email, WhatsApp.
- **Address** — line1/line2, area (from `areas`), city, pincode.
- **Map picker** — `@vis.gl/react-google-maps` (bun add), draggable pin + Places autocomplete → sets `latitude/longitude/address`.
- **Working hours** — 7-day editor (open/closed per day, open/close time). Hidden for Job Recruiter & Event Organizer.

### Phase 4 — Steps 7–10 (media, docs, plan, review)

- **Gallery upload** — up to 8 images to `merchant-media/<application_id>/gallery/`. Validate mime + 3MB cap.
- **Documents** — dynamic list by vertical (Restaurant → FSSAI; Property → RERA; Service → trade license; all → GST/PAN/Aadhaar). Number field + optional file upload to private `vendor-docs`.
- **Subscription plan** — cards for Free / Silver / Gold with feature bullets, single-select.
- **Review** — read-only summary of every step with Edit-jump links + Terms checkbox + **Submit**.
- On submit → `status='submitted'`, `submitted_at=now()`, toast + redirect to `/vendor/onboarding/pending`.

### Phase 5 — Pending + Admin approval + Dashboard hook

- `/vendor/onboarding/pending` — friendly waiting state showing submission summary + timeline.
- `/_authenticated/admin/applications` — table (filter by status/vertical), row → detail view with all steps + doc previews (signed URLs) + Approve/Reject buttons + notes.
- On **Approve** → server fn creates `merchants` row from `payload`, links `plan_id`, sets `merchant_id` on application, status `approved`, publishes automatically. On **Reject** → status `rejected`, `admin_notes` shown to vendor with "Edit & resubmit" button that reopens the wizard.
- Vendor dashboard: pending applications section + link into wizard to resume drafts.

---

### Technical notes

- **Wizard state**: single JSONB `payload` in DB is source of truth; wizard reads/writes via draft hook. No client-only local storage — resume from any device.
- **Per-vertical config**: `src/lib/onboarding/verticals.ts` — array of step keys + required docs + facet schema per vertical. Wizard renders from config, no branching hell.
- **Reused components**: `EmptyState`, `StatusBadge`, `ListingCard` (for review preview), existing `AppShell`/`SiteLayout`.
- **SEO**: onboarding + admin routes `noindex,nofollow`.
- **Security**: `has_role` gates admin; trigger prevents owner from mutating `status`/`merchant_id`; docs bucket private with owner-scoped path RLS.
- **UI states**: loading skeletons per step, error toasts, empty states in admin queue, success toast on submit.

---

Once you approve, I'll start Phase 1 (migration) — then request the `TWILIO_API_KEY` secret and connect the Google Maps connector before wiring the wizard.
