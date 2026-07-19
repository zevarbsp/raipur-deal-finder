
# Raipur Deal — Admin Panel Blueprint

A single request to "build everything" would produce shallow placeholders — exactly what you told me to avoid. Instead I'll deliver a real Admin SaaS in **6 phases**, each phase fully functional, using existing tables, components, and RBAC (`has_role`). You approve the plan, then I ship Phase 1 immediately and continue phase-by-phase.

---

## Foundation (built in every phase)

**Route gate**: `src/routes/_authenticated/admin/` — `beforeLoad` checks `has_role(super_admin | city_admin | moderator | content_manager | marketing_manager | seo_manager | vendor_manager | support)` via RPC. Non-admins redirect to `/`.

**Shell** (`AdminShell.tsx`) — reuses shadcn `Sidebar`:
- Collapsible sidebar (grouped nav, 40+ items)
- Top bar: global CMD+K palette, breadcrumbs, dark/light toggle, notifications, profile
- Right-side **Drawers** (not modals) for create/edit
- Sticky save bar, optimistic mutations via TanStack Query, toast + undo
- Recycle bin pattern via `deleted_at` soft-delete column added per table

**Reused primitives**: `DataTable` (new, TanStack Table), `EntityDrawer`, `FilterBar`, `BulkActionBar`, `StatusBadge`, `MediaPicker`, `RichEditor` (Tiptap), `SEOFields`, `LocationPicker` (existing), `ImageDropzone`. Every module composes these — zero duplicated tables/forms.

**New DB (single migration in Phase 1)**:
- `admin_activity_logs` (actor, action, entity, entity_id, diff, ip, ua)
- `site_settings` (key, value jsonb, updated_by) — one row per key
- `homepage_sections` (id, key, title, subtitle, layout, source, filters jsonb, limit, sort, enabled, visible_desktop, visible_mobile, position)
- `menus` (location, items jsonb) — header/footer/sidebar frontend nav
- `banners` (title, image, cta, target_url, placement, start_at, end_at, enabled)
- `coupons` (code, type, value, min_order, usage_limit, expires_at, scope jsonb)
- `offers` (title, merchant_id, discount, terms, dates, featured)
- `search_synonyms`, `search_blocked_terms`, `popular_searches`
- `ai_prompts` (key, version, content, active) — Raipur Guide prompt versioning
- `ai_conversation_logs` (user_id, session, messages jsonb, mode, tokens)
- `notifications_outbox` (channel: push/email/sms/whatsapp, payload, status)
- `media_folders`, `media_assets` (extends `merchant-media` bucket)
- `redirects` (from, to, status)
- `import_jobs`, `export_jobs`
- `saved_views` (per-user table filters)

Every table: `is_demo`, `deleted_at`, `created_by`, timestamps, RLS scoped to admin roles via `has_role`, proper GRANTs.

---

## Phased Delivery

### Phase 1 — Shell + Dashboard + Global (ship now)
- Admin route gate + `AdminShell` + grouped sidebar
- CMD+K command palette (routes, entities, actions)
- Dashboard: KPI cards (Businesses, Users, Pending Approvals, Reviews, AI Searches today), charts (Recharts) for growth/top areas/top categories, activity feed, quick actions
- `admin_activity_logs` + logger util wrapping every mutation
- Site Settings shell (branding: logo, favicon, theme colors, contact)
- Dark/light mode toggle persisted
- Recycle bin route (cross-entity)
- Migration for foundation tables above

### Phase 2 — Content & Directory
- **Businesses/Merchants** manager: DataTable with server-side pagination, faceted filters (category, area, status, verified, featured, is_demo), bulk approve/reject/feature/verify/suspend, side-drawer editor with tabs (Basic, Gallery, Timings, Amenities, SEO, FAQs, Products, Analytics, Nearby)
- **Categories** tree editor (drag-drop reorder, icon picker, color, visibility, SEO)
- **Areas / Cities** manager with map picker (existing `LocationPicker`) — multi-city scaffolding
- **Media Library** (folders, upload, WebP conversion via canvas, bulk delete, search) on existing `merchant-media` bucket
- **Reviews** moderation queue
- **Places** / verticals share the same DataTable + drawer with per-vertical facet schemas (already in `listings` JSONB)

### Phase 3 — Frontend Builder
- **Homepage Builder**: drag-drop section list, live preview iframe (`/?preview=draft`), per-section config panel (layout, data source auto/manual, filters, limits, device visibility, copy, background)
- **Widgets** manager (extends existing `sidebar_widgets`)
- **Menus** editor (header/footer/bottom nav/drawer)
- **Banners** with scheduling and placement targeting
- Frontend reads sections/menus/banners from DB with `stale-while-revalidate`; no hardcoded homepage content

### Phase 4 — Commerce & Engagement
- **Vendors** & **Vendor Applications** review flow (extends existing `vendor_applications`)
- **Subscription Plans** editor
- **Offers / Coupons / Collections** CRUD with homepage placement
- **Orders / Bookings / Leads** unified inbox
- **Notifications**: composer for Push / Email / SMS / WhatsApp with audience segments, template library, scheduling, outbox status
- **Blog** rich editor (Tiptap), scheduled publishing, OG image upload, tags

### Phase 5 — AI, Search & SEO
- **AI Guide Manager**: prompt versioning (activate/rollback), intent → category mapping table, recommendation rules, fallback templates, conversation logs viewer with filters, token/cost analytics
- **Search Manager**: synonyms, blocked terms, popular searches dashboard, ranking boosts per merchant
- **SEO Manager**: per-route meta overrides, JSON-LD templates, sitemap regenerate, robots.txt editor, redirects, canonical rules, broken-link crawler job, OG image bulk generator

### Phase 6 — Ops
- **Analytics** dashboards (visitors, business views, calls, WhatsApp clicks, directions, searches) — reads from `admin_activity_logs` + event table
- **Reports** exports (CSV/Excel/JSON) via server functions
- **Import / Export** wizard with column mapping, dry-run, progress
- **Demo Data** panel: generate by category (reuses existing seed scripts), reset, delete-where-`is_demo=true` (one-click, confirmed)
- **Roles & Permissions** editor (extends `user_roles` + new `role_permissions` table)
- **System**: activity/audit logs viewer, error logs, backup trigger, cron/queue status (pg_cron introspection)

---

## Technical Details

- **Stack**: TanStack Start + Query + Table, shadcn/ui, Tailwind v4, Framer Motion (subtle), Recharts, Tiptap, Supabase RLS.
- **Server functions** (`src/lib/admin/*.functions.ts`) with `requireSupabaseAuth` + role check inside handler; `supabaseAdmin` only for privileged ops (role grants, service-role writes).
- **RBAC helper** `requireAdminRole(context, roles[])` used in every admin server fn.
- **Optimistic mutations** with rollback; **saved views** persist per-user filters.
- **Audit trail**: every write goes through `logAdminAction()` middleware.
- **No duplicates**: reuse `MerchantCard`, `ListingCard`, `LocationPicker`, `AccountShell`, existing `RichEditor` if present, `widget-registry`. New `DataTable` becomes the single table primitive across all 40+ modules.

---

## Approval

Reply **"Approve Phase 1"** (or "Approve all — start with Phase 1") and I ship the shell, dashboard, CMD+K, activity logs, settings, and the foundation migration in the next turn. Then each subsequent phase on request.

Want any phase reordered, or a module added/removed before I start?
