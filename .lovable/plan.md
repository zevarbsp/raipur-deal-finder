
# Raipur Deal — Complete SEO Optimization Plan

## Current state (audited)

Solid foundation already shipped by prior sprints:
- `__root.tsx` has default title/description, OG tags, Organization + WebSite JSON-LD.
- `robots.txt` correctly disallows `/auth`, `/reset-password`, `/vendor`, `/admin`, `/account`.
- Dynamic `sitemap.xml` route indexes shops (merchants), listings (5 verticals), blog posts.
- Detail routes (`deals/$slug`, `shops/$slug`, `resorts/$slug`, `blog/$slug`, `places/$slug`, `jobs/$slug`, `events/$slug`, `property/$slug`, `marketplace/$slug`, `services/$slug`) all set title, description, og, canonical + JSON-LD.
- Vertical index routes all have unique head metadata.

**Gaps to close (this plan):**
1. `privacy.tsx` and `terms.tsx` mistakenly ship `robots: noindex` — public policy pages should be indexable.
2. Sitemap missing: `/resorts`, `/trip-planner`, all 16 resort slugs (data in `src/lib/resorts.ts`), `/search` (intentionally excluded).
3. Sitemap `BASE_URL = ""` — should resolve absolute URLs from request host (crawlers accept relative but absolute is preferred, and required for `og:url` server-side rendering).
4. 16 route components render no `<h1>` (jobs/events/property/marketplace/services/rentals/buy-sell index + all $slug detail routes that rely on template components).
5. Shared card components (`ListingCard`, `MerchantCard`, `ListingItemCard`) and 12 in-route `<img>` tags are missing `alt` attributes.
6. No `loading="lazy"` / explicit `width`/`height` on non-hero images → CLS + LCP hit.
7. No `BreadcrumbList` JSON-LD on deep routes (detail pages) → weaker rich results.
8. No `og:image` fallback on vertical index routes (share previews on `/shops`, `/deals`, etc. use root fallback).
9. Internal-linking is thin: card grids link out but no cross-vertical "Related" or "Nearby" blocks on detail pages.
10. No absolute `og:url` — relative paths work but social crawlers prefer absolute.

---

## Step 1 — Indexability & policy fixes (30 min)
- Remove `robots: noindex` from `privacy.tsx` and `terms.tsx`; keep `noindex` only on `/auth`, `/reset-password`, `/vendor/*`, `/admin/*`, `/account/*`, `/search`.
- Add explicit `robots: noindex` head entries on `/search`, `/vendor.*`, `/account.*`, `/admin.*` routes as a belt-and-braces layer beside robots.txt.
- Verify `robots.txt` `Sitemap:` line is absent (correct — we serve dynamic sitemap; hosting adds directive at deploy).

## Step 2 — Sitemap completeness (30 min)
Extend `src/routes/sitemap[.]xml.tsx`:
- Add static entries: `/resorts`, `/trip-planner`.
- Import `RESORTS` from `src/lib/resorts.ts` → emit one entry per `resort.slug` under `/resorts/${slug}`.
- Resolve `BASE_URL` from request headers (`x-forwarded-proto` + `host`) so `<loc>` is absolute.
- Emit `<lastmod>` for every entry (fall back to build time when missing).

## Step 3 — Heading hierarchy (H1-H6) (45 min)
One and only one `<h1>` per route, semantic H2/H3 below.
- Add `<h1 className="sr-only">…</h1>` (or visible where the page has a real title) to each of the 16 routes missing one — index pages get a visible H1 in the hero band; detail templates (`ListingDetailRoute`, `ListingDetail`) render a top-level `<h1>` for the listing title, existing subheads demote to `<h2>`.
- Audit `src/components/shared/ListingDetail.tsx` + `ListingDetailRoute.tsx` — ensure title is `<h1>`, section labels are `<h2>`, card grid items are `<h3>`.
- No skipped levels (H1→H3) anywhere.

## Step 4 — Alt text + image accessibility (45 min)
- Add descriptive `alt` (business/listing name + type) to every `<img>` in:
  - `ListingCard`, `MerchantCard`, `ListingItemCard`
  - `RotatingMerchants`, `SwipeDeals`
  - `blog.tsx`, `blog.$slug.tsx`, `deals.$slug.tsx`, `shops.$slug.tsx`, `resorts.tsx`, `directory.tsx`, `places.tsx`, `restaurants.tsx`, `vendor.shops.*`
- Decorative-only images (badges, icon backdrops) get `alt=""` + `role="presentation"`.
- Same pass adds explicit `width`/`height` to prevent CLS.

## Step 5 — Lazy loading & performance (Core Web Vitals) (45 min)
- Every `<img>` below the fold gets `loading="lazy"` + `decoding="async"`.
- LCP images (hero on `/`, cover on detail routes) get `loading="eager"` + `fetchpriority="high"` and a `<link rel="preload" as="image">` via `head().links`.
- `BlurImage` component: ensure `sizes` attribute set on responsive images.
- Confirm `RaipurGuide` stays `React.lazy` (verify no static SSR import).
- Add `Cache-Control: public, max-age=1800, s-maxage=1800` on sitemap (already present ✔), add same for any new public JSON endpoints.

## Step 6 — Structured data (JSON-LD) expansion (45 min)
- Add `BreadcrumbList` JSON-LD to every detail route (`/shops/$slug`, `/deals/$slug`, `/resorts/$slug`, `/blog/$slug`, `/places/$slug`, `/jobs/$slug`, `/events/$slug`, `/property/$slug`, `/marketplace/$slug`, `/services/$slug`). Helper `src/lib/seo/breadcrumbs.ts`.
- Add `ItemList` JSON-LD to vertical index routes (`/shops`, `/deals`, `/resorts`, `/restaurants`, `/property`, `/jobs`, `/events`, `/marketplace`, `/services`) enumerating first 20 items.
- `Article` schema on `/blog/$slug` — verify `datePublished`, `dateModified`, `author`, `image` populated.
- `LocalBusiness` schema on `/shops/$slug` — verify `address`, `geo`, `telephone`, `openingHours`, `aggregateRating` when reviews > 0.
- `FAQPage` on `/resorts/$slug` (already present ✔) — add to any other route with FAQs.
- Sitewide `WebSite` schema in `__root.tsx` (present ✔) — extend with `SearchAction` pointing to `/search?q={search_term_string}`.

## Step 7 — Canonical, og:image & friendly URLs (30 min)
- Verify every leaf route has exactly ONE `<link rel="canonical">` (in leaf `head().links`, not root).
- Add `og:image` fallback to each vertical INDEX route (`/shops`, `/deals`, `/resorts`, etc.) using a category cover from `src/assets/` (uploaded via `lovable-assets` when a real hero image is picked; skip if not — no placeholders).
- Confirm URLs are lowercase-slug, hyphen-separated (already true in DB — spot-check merchant slug generator).
- Add TanStack `redirect()` for any legacy admin URLs moving under new shell (from prior refactor plan) — no dead 404s.

## Step 8 — Internal linking strategy (1h)
Increases crawl depth and topical authority.
- **Detail pages**: add a "Related in {area}" block (4 cards) + "More in {category}" block (4 cards) at the bottom of each `$slug` route. Reuse `ListingCard`; server-fetch in loader.
- **Vertical index pages**: add a "Popular areas" chip row linking to filtered views (`/shops?area=civil-lines`, etc.) → drives long-tail crawl.
- **Footer** (already in `SiteLayout`): audit; ensure every top-level vertical + city area (top 10) linked.
- **Blog `/blog/$slug`**: add "Related posts" (3 cards) by tag/category.
- **Home `/`**: verify every vertical section has a "View all →" link to its index.
- **`Breadcrumbs` component** rendered visibly on every detail page (semantic `<nav aria-label="Breadcrumb">` with `<ol>`).

---

## Verification (after all steps)
- Run `bun run build` — zero TypeScript errors.
- Trigger `seo_chat--trigger_scan` and confirm zero failing findings.
- Manual spot-check with Playwright: fetch `/`, `/shops/<slug>`, `/blog/<slug>` and assert `<h1>`, `<link rel="canonical">`, JSON-LD blocks, and `og:image` present.
- Curl `/sitemap.xml` → verify `<loc>` absolute, resort URLs included.
- Curl `/robots.txt` → verify only intended paths disallowed.

## Non-goals
- No visual redesign, no new routes, no shell changes.
- No paid schema (Product schema on marketplace items is deferred until pricing is real).
- No hreflang (single-city today — will add when second city launches).

## Effort
~5 hours total across 8 steps. Steps 1–2 shippable in one small edit batch; Steps 3–5 are the bulk of the touched files (~30 files); Steps 6–8 add helpers + loader tweaks.
