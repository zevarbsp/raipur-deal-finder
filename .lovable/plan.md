
# Raipur Deal — Audit Report & Implementation Plan

## 1. Audit findings (no code changed)

### Inventory
- **91 routes**, 51 components, 27.9K LOC (2.1K generated).
- **Admin**: 34 admin route files. **31 are `AdminPlaceholder` stubs** — only `/admin` (dashboard), `activity`, `settings` are wired. `admin.applications.*` and `admin.widgets.tsx` live under the old `AppShell` and are not linked from the new `AdminShell` sidebar.
- **Public verticals**: 7 verticals (jobs, property, marketplace, events, places, restaurants, services) exist both at top-level (real pages) and under `admin/verticals/*` (stubs). Not duplicates — intentional public vs admin pair.
- **Supabase**: 38 tables, all with RLS + policies. `is_admin()`, `has_role()`, guard triggers on merchants/vendor_applications are healthy.

### Duplicates / consolidation candidates
- **Cards**: `ListingCard` + `MerchantCard` + `ListingItemCard` — 3 card primitives with overlapping props (image, title, rating, area, price). Consolidate into a single `EntityCard` variant API; keep existing exports as thin adapters.
- **Layouts**: `AppShell`, `PageShell`, `SiteLayout`, `AdminShell` — 4 shells. `AppShell` (17 routes) and `SiteLayout` overlap; `admin.applications.*` + `admin.widgets.tsx` still on `AppShell` and should move under `AdminShell` chrome.
- **Detail templates**: `ListingDetail` + `ListingDetailRoute` — collapse into one.

### Largest files (technical debt to split, not rewrite)
- `src/routes/index.tsx` **1,200 LOC** — extract homepage sections into `src/components/home/*` blocks driven by `homepage_sections` table.
- `src/lib/raipur-guide.functions.ts` **1,191 LOC** — split by mode (wedding/food/health/travel router modules).
- `src/components/assistant/RaipurGuide.tsx` **948 LOC** — extract message renderer, section blocks, action bar. Already lazy-loaded ✔.
- `src/lib/resorts.ts` **939 LOC** — migrate demo array into DB (`listings` w/ vertical='resort') so admin CRUD manages it.

### Dead / risky
- Duplicate `use-session-user` hardcodes role names `"vendor"`/`"admin"` — schema uses `vendor_owner`, `super_admin`, etc. `isAdmin`/`isVendor` always return **false**. Bug.
- No `og:image` on leaf routes (deal/shop/resort/place detail) — SEO gap flagged in prior audit still open.
- Missing composite indexes: `merchants(area_id, category_id)`, `listings(vertical, status, published_at)`, `reviews(merchant_id, is_approved)`.
- `admin.applications.tsx` (legacy) not reachable from new sidebar → dead surface.

### Security / validation
- All tables RLS ✔, GRANTs ✔. `admin_activity_logs` write-open to any authenticated user (schema check needed) — verify insert policy restricts to admin/service.
- `upsertSetting` writes activity log ✔, but most admin server fns not yet written — must all `assertAdmin` + log.

---

## 2. Phased implementation plan

Every phase reuses `AdminShell`, `KpiCard`/`PanelCard`, `EntityCard` (post-Phase-2), `EmptyState`, shadcn `DataTable`, `Sheet` (drawer), Zod + `react-hook-form`. **No new shells, no new card libraries.**

### Phase 0 — Foundations (shared primitives) ~ 4 files
Ships the reusable pieces every later phase depends on. Skipping this = each admin page reinvents its table + drawer.
- Add `src/components/admin/DataTable.tsx` (TanStack Table wrapper: sort, filter, pagination, row selection, bulk actions).
- Add `src/components/admin/EntityDrawer.tsx` (side sheet + Zod form scaffold).
- Add `src/lib/admin/audit.ts` helper — every write goes through `logActivity()`.
- Fix `use-session-user` role names (bug fix; unblocks role-gated UI). **Breaking risk: low** — only affects `isAdmin/isVendor` booleans that were already false.

### Phase 1 — Core content CRUD (replace 6 stubs) ~ 12 files
Highest-value: unlocks non-code control of everything users see.
- `/admin/businesses` — merchants CRUD, bulk verify/publish, area/category filters.
- `/admin/categories` — tree editor (dnd-kit already installed via shadcn? verify), icon/color/SEO.
- `/admin/areas` — CRUD + map picker (reuse `MapPicker`).
- `/admin/reviews` — moderation queue (approve/reject/feature).
- `/admin/users` — list + role assignment (writes to `user_roles`).
- `/admin/vendors` — merges legacy `admin.applications.*` into new shell, then delete legacy files.
- **Reuses**: `AdminShell`, `DataTable`, `EntityDrawer`, `MapPicker`, `StatusBadge`, `EmptyState`.
- **Breaking risk**: legacy `/admin/applications` URL — add TanStack redirect to `/admin/vendors`.

### Phase 2 — Frontend builder (replace 4 stubs) ~ 10 files
Lets admins reshape the site without code — the whole point of the panel.
- `/admin/homepage` — sortable `homepage_sections` editor, live preview iframe.
- `/admin/menus` — header/footer/bottom-nav JSON editor with schema.
- `/admin/banners` — schedule + placement CRUD, already table exists.
- `/admin/media` — media library (bucket `merchant-media` + `media_assets` table).
- Refactor `src/routes/index.tsx` (1200 LOC) to consume `homepage_sections` — split into `<HomeHero>`, `<HomeSection>`, `<HomeGrid>` blocks in `src/components/home/`. **Existing visual design preserved** — same tokens, same components, only source-of-truth changes.
- **Breaking risk**: medium. Mitigation: keep hardcoded fallback if `homepage_sections` returns empty.

### Phase 3 — Commerce & engagement (replace 4 stubs) ~ 8 files
- `/admin/offers` — deals/coupons CRUD (tables exist).
- `/admin/coupons` — code generator + validity/usage caps.
- `/admin/blog` — blog CRUD with markdown editor (reuse existing `blog_posts`).
- `/admin/notifications` — outbox viewer + broadcast composer.

### Phase 4 — AI, Search, SEO (replace 5 stubs) ~ 8 files
- `/admin/ai-guide` — `ai_prompts` version editor + preview, `ai_conversation_logs` viewer.
- `/admin/search` — `search_synonyms`, `search_blocked_terms`, `popular_searches` CRUD.
- `/admin/seo` — per-route meta templates via `site_settings` (`seo.templates` key). Adds `og:image` to leaf detail routes (fixes prior audit gap).
- **Split** `raipur-guide.functions.ts` into mode routers (`guide/wedding.ts`, `guide/food.ts`, …) as pure refactor — same public API.

### Phase 5 — Ops & Analytics (replace 4 stubs) ~ 6 files
- `/admin/analytics` — Recharts dashboards from `admin_activity_logs`, `ai_conversation_logs`, `popular_searches`.
- `/admin/reports` — saved views (table exists).
- `/admin/import-export` — CSV importer/exporter jobs (tables exist).
- `/admin/demo-data` — one-click reset of `is_demo=true` rows.

### Phase 6 — Perf + DB hardening ~ migration + 3 files
- Add composite indexes listed above (migration).
- Split `RaipurGuide.tsx` + `routes/index.tsx` per audit.
- Consolidate `ListingCard`/`MerchantCard`/`ListingItemCard` into one `EntityCard` (adapters keep old imports working — **no breaking changes**).
- Move resorts demo data into `listings` table so `/resorts` and `/admin/verticals/hotels` share one source.

---

## 3. Reusable components inventory (must reuse, never duplicate)

| Purpose | Reuse |
|---|---|
| Admin chrome | `AdminShell` |
| KPI / panel | `KpiCard`, `PanelCard` |
| Cards | `EntityCard` (after Phase 6); today: `ListingCard` / `MerchantCard` |
| Tables | `DataTable` (Phase 0) |
| Forms | shadcn `Form` + Zod, `EntityDrawer` |
| Empty/error | `EmptyState`, root `errorComponent` |
| Media | `BlurImage`, `merchant-media` bucket |
| Location | `MapPicker`, `LocationPicker` |
| Auth guard | `_authenticated/route.tsx` (managed) + `assertAdmin()` server-side |

## 4. Non-goals / guardrails
- No redesign, no new color tokens, no new shells.
- No rewrite of homepage — extract-in-place.
- Legacy `admin.applications.*` + `admin.widgets.tsx` are **migrated then deleted**, not left as duplicates.
- Every write hits `logActivity`; every server fn calls `assertAdmin` (or `requireSupabaseAuth`).

## 5. Estimated impact
- **~50 files touched** across all phases (35 new admin routes/components, 8 refactors, 5 deletes, 2 migrations).
- **0 known breaking changes** for end users if Phase 2 homepage keeps a fallback.
- **1 bug fix** shipped in Phase 0 (`use-session-user` role names).

Reply **"Start Phase 0"** (or name any phase / combo) and I'll build it.
