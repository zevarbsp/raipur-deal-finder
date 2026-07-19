
# Raipur Deal — Refactoring & Optimization Plan

Goal: pay down technical debt uncovered across prior audits without changing product surface, visual design, or breaking URLs. Every step is independently shippable, reversible, and gated by build + typecheck + a smoke pass on the affected routes.

Guiding rules (from constitution): reuse over duplication, no new shells/tokens, no rewrites — extract-in-place, one module at a time, RLS + Zod on every server write, LCP/perf budget respected.

---

## Step 0 — Safety net (0.5 day)
Prevent regressions before touching anything.
- Add `bun run typecheck` + `bun run build` to a single `verify` script; run after every step.
- Snapshot current bundle size (`vite build --mode production` stats) and Lighthouse scores for `/`, `/shops`, `/deals/$slug`, `/admin`.
- Freeze list of public URLs that must keep working (redirect table if any move).

**Exit:** baseline metrics stored in `.lovable/perf-baseline.json`.

---

## Step 1 — Critical correctness fixes (0.5 day)
Pure bug fixes, no refactor.
- `useSessionUser`: role list is already fixed — audit call sites and delete any remaining hardcoded `"admin"`/`"vendor"` string checks in components.
- Replace remaining `window.confirm()` in admin routes with the existing shadcn `AlertDialog` pattern used in `/admin/blog`.
- Add `zod` UUID validation on every server fn that accepts an `id` (grep `\.functions\.ts` for `z.string()` on id params).
- Verify `admin_activity_logs` INSERT policy is admin-only (not any authenticated).

**Exit:** typecheck green, no `window.confirm` in `src/routes/_authenticated/admin/**`.

---

## Step 2 — Consolidate card primitives (1 day)
Kill the `ListingCard` / `MerchantCard` / `ListingItemCard` triplet.
- Introduce `src/components/shared/EntityCard.tsx` with a discriminated `variant` prop (`listing | merchant | compact`) covering the union of current props.
- Re-export old names as thin adapters that forward to `EntityCard` — **zero import-site changes**.
- Ship. Later, migrate call sites opportunistically; delete adapters only when unused.

**Exit:** three files become adapters (<20 LOC each), one canonical implementation.

---

## Step 3 — Layout shell consolidation (1 day)
Four shells (`AppShell`, `PageShell`, `SiteLayout`, `AdminShell`) → two (`SiteLayout` for public, `AdminShell` for admin).
- Migrate the 17 routes on `AppShell` to `SiteLayout` (mobile-first `max-w` container + `BottomNav` already match).
- Move legacy `admin.applications.*` + `admin.widgets.tsx` under `AdminShell`; add TanStack redirect from old paths.
- Delete `AppShell.tsx` and `PageShell.tsx` once no imports remain.

**Exit:** `rg "AppShell|PageShell"` returns zero hits; all old URLs redirect.

---

## Step 4 — Split oversized files (1.5 days)
No behaviour change — pure extraction.
- `src/routes/index.tsx` (1200 LOC) → `src/components/home/{Hero,Sections,Grid,Rotator}.tsx`, driven by existing `homepage_sections`. Keep hardcoded fallback if table empty.
- `src/components/assistant/RaipurGuide.tsx` (948 LOC) → `MessageRenderer`, `SectionBlocks`, `ActionBar` subcomponents in `src/components/assistant/parts/`.
- `src/lib/raipur-guide.functions.ts` (1191 LOC) → mode routers under `src/lib/guide/{wedding,food,health,travel,shopping}.ts`, orchestrator keeps public API.
- `src/lib/resorts.ts` (939 LOC) → seed into `listings` table (vertical=`resort`) via migration; `/resorts` and `/admin/verticals/hotels` share one source.

**Exit:** no single file >500 LOC in touched paths; public API of guide unchanged.

---

## Step 5 — Database & query performance (0.5 day)
- Migration: composite indexes  
  `merchants(area_id, category_id)`, `listings(vertical, status, published_at DESC)`, `reviews(merchant_id, is_approved)`.
- Run `supabase--slow_queries`; add targeted indexes for top 5.
- Convert dynamic `.select("...")` variable chains to the `sel()` + `.returns<T>()` pattern (query-builder-type-performance) in `content.functions.ts` and `listings.functions.ts` to cut tsgo time.
- Verify all admin server fns call `assertAdmin` + `logActivity`.

**Exit:** typecheck wall-time down measurably; slow-query top-5 improved.

---

## Step 6 — Frontend performance (1 day)
- Route-level code split audit: ensure no route file `export`s its component (breaks auto-split).
- Preload LCP image on `/` via `head().links`.
- Convert bundled hero/cover images to AVIF+WebP via `vite-imagetools`.
- Add `loading="lazy"` + explicit width/height on every `BlurImage` usage.
- Move `RaipurGuide` behind `React.lazy` + `<ClientOnly>` (already lazy — verify no static import from SSR routes).

**Exit:** LCP < 2.5s on `/`, JS transfer for `/` down ≥20% vs. baseline.

---

## Step 7 — SEO & metadata pass (0.5 day)
- Add `og:image` to every leaf detail route (`deals/$slug`, `shops/$slug`, `resorts/$slug`, `blog/$slug`, `places/$slug`, `property/$slug`, `jobs/$slug`, `events/$slug`, `marketplace/$slug`). Derive from loader data; omit when absent.
- Ensure every public route has unique `title`, `description`, `canonical`, JSON-LD (`LocalBusiness` / `Article` / `Event` / `Product`).
- Regenerate `sitemap.xml` route to include new leaves.

**Exit:** Lighthouse SEO = 100 on 5 sampled routes.

---

## Step 8 — Security & validation hardening (0.5 day)
- Zod schema for every `createServerFn().inputValidator()` — no `z.any()`, no bare `z.string()` for ids.
- Storage: enforce mime + size limits on `merchant-media` / `vendor-docs` at upload time (server fn), not just client.
- Rate-limit sensitive endpoints (`raipur-guide`, `auth`, review submission) via a simple `rate_limits` table + server-fn middleware.
- Confirm no client-side role gates decide data access (server always re-checks via `assertAdmin` / RLS).

**Exit:** security scan clean; ignored findings documented in `@security-memory`.

---

## Step 9 — Dead code & dependency prune (0.5 day)
- `knip` (or `ts-prune`) pass → delete unused exports, routes, components.
- Re-run `bun add`/`bun remove` cycle to drop transitive deps orphaned after Step 3.
- Delete adapter files from Step 2 whose original names are no longer imported.

**Exit:** `knip` reports 0 unused files/exports in `src/`.

---

## Step 10 — Verification & docs (0.5 day)
- Compare against Step 0 baseline: bundle size, LCP, TTI, typecheck time.
- Update `.lovable/plan.md` audit section with new numbers.
- Update `mem://constitution` only if a new rule emerged.
- Publish.

**Exit:** baseline improved on every tracked metric; no product regression.

---

## Sequencing & risk

```text
Step 0 ──► 1 ──► 2 ──► 3 ──► 4 ──► 5 ──► 6 ──► 7 ──► 8 ──► 9 ──► 10
 safety   bugs  cards shells split  db    perf  seo   sec  prune ship
```

Total: ~7 working days. Each step is independently shippable — stop at any point without leaving the app in a broken state.

## Non-goals
- No new features. No redesign. No token/color changes. No new shells. No URL changes without a redirect. No rewrites — extract only.

Reply **"Start Step N"** (or a range like "Steps 1-3") to begin.
