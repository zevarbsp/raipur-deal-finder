
---

# SEO, Blog & AI Visibility Architecture (Lightweight)

Goal: rank in Google + surface inside AI answers (AI Overview, ChatGPT, Gemini, Perplexity, Bing Copilot) for **every "X in Raipur" / "best X near me" query** — with an architecture that scales to 10+ cities without rewrites.

Guiding principles:
- **Content = database, not CMS pages.** Every listing, category, area and offer is a row → generates a URL, meta, schema, and AnswerBlock automatically.
- **One SEO engine, all verticals.** No per-module meta code. A shared `seo/` module owns titles, descriptions, canonicals, breadcrumbs, JSON-LD.
- **AI-first output.** Every commercial page ships a machine-readable AnswerBlock + JSON-LD + `llms.txt` entry so LLM crawlers can quote us without parsing JS.
- **City-scoped by default.** `city` is a first-class URL segment and schema field — multi-city launch = seed rows, not new code.

---

## 1. URL Architecture (SEO-friendly, stable, city-scoped)

Canonical URL patterns (all lowercase, hyphenated, no trailing slash, no query for indexable pages):

```text
/                                              → Home (Raipur default)
/raipur                                        → City home (future multi-city)
/raipur/<vertical>                             → Vertical index (shops, restaurants, services…)
/raipur/<vertical>/<category-slug>             → Category landing  (jewellery-shops)
/raipur/<vertical>/<category>/<area-slug>      → Category × Area  (jewellery-shops/civil-lines)
/raipur/<vertical>/<category>/<merchant-slug>  → Merchant/listing detail
/raipur/offers                                 → Offers hub
/raipur/offers/<offer-slug>                    → Offer detail
/raipur/events/<event-slug>                    → Event detail
/raipur/near-me/<category-slug>                → Geo-intent landing (client-resolves area)
/blog                                          → Blog index
/blog/<category-slug>                          → Blog category
/blog/<post-slug>                              → Blog post
/best/<topic-slug>-in-raipur                   → Programmatic "Best of" pages
```

Rules:
- Slugs are immutable once published; renames emit a `301` from old slug (slug_redirects table).
- Filters (sort, price, open-now) use query params and are `noindex` unless the combo is curated.
- Pagination uses `?page=N` with self-canonical + `rel="prev/next"` in `<head>`.
- No duplicate hosts: `www` → apex 301; `http` → `https` 301.

---

## 2. Meta & Head Engine (shared, module-agnostic)

Single helper `buildSeo({ type, entity, city })` returns `{ title, description, canonical, og, twitter, robots, jsonLd[] }` consumed by every route's `head()`.

Title templates (≤60 chars, keyword-first, city-suffixed):
- Category: `Best {Category} in {City} — {N}+ Verified | Raipur Deal`
- Category × Area: `{Category} in {Area}, {City} — Reviews & Contact`
- Merchant: `{Name} — {Category} in {Area}, {City} | Reviews, Hours, Offers`
- Offer: `{Discount}% off at {Merchant} — {Category} Deal in {City}`
- Blog: `{Post Title} ({Year}) | Raipur Deal`

Description templates (≤155 chars): populated from entity attributes (rating, price band, hours, USP tags). Fallback template if fields missing — never empty, never "Lovable Generated Project".

Canonical + og:url self-reference the route (leaf-only canonical per template rule). og:image is generated per entity (hero photo → OG variant); omitted if none — hosting fallback handles it.

Robots: `index,follow` default. `noindex` for: search results, filter combos, staff/admin, thin/empty listings, unpublished drafts.

---

## 3. Schema Markup (JSON-LD, per page type)

Emitted server-side via route `head().scripts`. One schema chosen per page; secondary schemas stack (Breadcrumb always stacks on deep routes).

| Page type            | Primary schema             | Stacks with          |
|----------------------|----------------------------|----------------------|
| Root                 | Organization + WebSite     | SearchAction         |
| City / Vertical hub  | CollectionPage             | BreadcrumbList       |
| Category landing     | ItemList (LocalBusiness[]) | BreadcrumbList, FAQPage |
| Merchant detail      | LocalBusiness (subtype)    | AggregateRating, Review, OpeningHoursSpec, GeoCoordinates, BreadcrumbList, FAQPage |
| Product/service item | Product / Service          | Offer, AggregateRating |
| Offer detail         | Offer + LocalBusiness ref  | BreadcrumbList       |
| Event detail         | Event                      | Place, Offer         |
| Blog post            | Article (+ HowTo if steps) | BreadcrumbList, FAQPage, Person (author) |
| Job                  | JobPosting                 | LocalBusiness (hiringOrg) |
| Property/Rental      | RealEstateListing / Product | Place                |

Rules:
- LocalBusiness `@type` picks the closest subtype (`Restaurant`, `JewelryStore`, `Plumber`, `RealEstateAgent`…) via category → schema map.
- `aggregateRating` only when ≥3 verified reviews (prevents Google penalty).
- FAQPage only when Q&A is on-page visible (Google requirement).
- All schema built via a typed `schema/` builder — no hand-written JSON strings in components.

---

## 4. Business SEO (per-merchant fields)

`merchants` table already carries name, category, city, area, hours, contact, geo. SEO layer adds:

- `seo_title` (nullable, override; else template) — 60 char cap enforced.
- `seo_description` (nullable override).
- `keywords[]` — 3-8 curated tags used in JSON-LD `keywords` + AnswerBlock; NOT rendered as meta keywords tag.
- `answer_block` — structured summary (what/where/price band/why-choose) rendered visibly + fed to LocalBusiness `description`.
- `verification_status` — verified badge unlocks `LocalBusiness.hasCredential`.
- Reviews (`reviews` table, verified only) → `AggregateRating` + up to 5 `Review` entries.

Vendor dashboard exposes a single **SEO tab**: preview of Google snippet, AI-suggest button (future), keyword picker from taxonomy, character counters. No raw meta editing.

---

## 5. Blog Architecture

Purpose: capture informational + "best of" intent that feeds transactional pages via internal links.

Data model (reuse existing tables where possible):
- `blog_posts` (slug, title, excerpt, body_mdx, cover_image, author_id, category_id, published_at, updated_at, city_id nullable, faq_jsonb, toc_jsonb, reading_minutes)
- `blog_categories` (slug, name, description)
- `blog_tags` + `blog_post_tags` (M:N)
- `authors` reuses `profiles` with `is_author=true`.

Post page must render:
- H1 = post title (single); Author + updated date + reading time; Cover image with `alt`.
- **Table of Contents** auto-built from H2/H3 (anchor links, sticky on desktop).
- **FAQ Section** at bottom (3-6 Q&A) → FAQPage schema.
- **Related Posts** — 3 by shared tags + same city.
- **Internal links** — every mention of a category/merchant auto-linkifies to its landing page (entity linker).
- **Related Listings widget** — pulls 3-5 merchants matching post's primary category+city (converts info → transaction).

Seed content roadmap (Phase 1 — 20 posts):
- Best {Category} in Raipur ×10 (jewellery, restaurants, salons, gyms, plumbers, electricians, wedding venues, coaching, hospitals, PGs)
- Top Wedding Venues in Raipur, Best Deals This Week, Best Restaurants in Civil Lines, Best Plumbers Near Me, etc.
- Refreshed monthly via `updated_at` bump + AI-assist draft.

---

## 6. Programmatic Landing Pages

Auto-generated from taxonomy — zero manual authoring. Cut-line: only publish pages with ≥5 listings (else `noindex` until threshold met).

Templates (all served by shared `<CategoryLanding>` component):
- `/raipur/<vertical>/<category>` — "Best {Category} in Raipur"
- `/raipur/<vertical>/<category>/<area>` — "Best {Category} in {Area}, Raipur"
- `/raipur/near-me/<category>` — geo-personalized (client) + city fallback for crawlers
- `/raipur/offers/<category>` — "{Category} Offers in Raipur"
- `/best/<topic>-in-raipur` — curated editorial (top-10 lists, ranked by score)

Each landing page contains:
1. H1 with primary keyword + city.
2. AnswerBlock (2-3 sentence direct answer) — feeds AI Overview.
3. Filtered ItemList (top N by score) with ListingCard.
4. Local context strip (top areas, avg price band, count).
5. FAQ (3-6 auto-generated Q&A from category template).
6. Internal links to sibling categories, areas, related blog posts.
7. BreadcrumbList + ItemList + FAQPage schema.

Sitemap partitions: `/sitemap.xml` index → `sitemap-core.xml`, `sitemap-merchants.xml`, `sitemap-categories.xml`, `sitemap-blog.xml`, `sitemap-offers.xml`. Each ≤50k URLs, gzipped. Regenerated hourly via cron on `/api/public/sitemap/rebuild`.

---

## 7. AI Visibility Layer

**AnswerBlock** — the single most important primitive. A visible on-page component (also emitted as `speakable` JSON-LD) that gives a direct, sourced answer in ≤80 words. Present on every commercial + blog route. Contents:
- 1-sentence direct answer (e.g. "The top-rated jewellery shops in Raipur are Tanishq (Pandri), Kalyan (Shankar Nagar), and PC Jeweller (VIP Road).")
- 3-5 bullet facts (price band, hours, verified count, last updated).
- Source line ("Based on {N} verified reviews · Updated {date}").

**llms.txt + llms-full.txt** at `/llms.txt`:
- `/llms.txt` — H1 + summary + curated H2 sections linking top hubs (categories, best-of, offers). Under 5KB.
- `/llms-full.txt` — full content dump of category + best-of + blog pages (markdown, no chrome) for LLM ingestion. Regenerated hourly.

**Public JSON APIs (crawler-friendly, no auth):**
- `GET /api/public/search.json?q=&city=` — top 20 results (name, category, area, rating, url).
- `GET /api/public/merchants/<slug>.json` — full LocalBusiness JSON.
- `GET /api/public/categories/<slug>.json` — ItemList.

**Entity-based SEO:**
- Every merchant, category, area is an **entity** with a stable ID + `sameAs` links (Google Maps, official site, social).
- Internal linking always uses entity anchor text ("Tanishq Raipur" not "click here").
- Wikidata `sameAs` for well-known brands where applicable.

**Helpful content signals:**
- Author bylines + `Person` schema on blog.
- `dateModified` bumped on real content changes.
- No AI slop: AI-drafted content requires human review + is flagged `reviewed_by`.
- "Last verified {date}" badge on merchant pages.

**Semantic search readiness:**
- Embeddings (Lovable AI Gateway) for merchants + posts stored in `pgvector` — powers on-site semantic search and future "answer engine" endpoint. Phase 2.

---

## 8. robots.txt & Crawler Access

```text
User-agent: *
Allow: /
Disallow: /admin
Disallow: /vendor
Disallow: /account
Disallow: /api/
Allow: /api/public/

# AI crawlers explicitly allowed
User-agent: GPTBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: CCBot
Allow: /

Sitemap: https://raipurdeal.com/sitemap.xml
```

(Sitemap directive added once domain is live; until then, keep placeholder-free per rules.)

---

## 9. Performance & Core Web Vitals (SEO ranking factor)

Budgets enforced in CI (already in Engineering Rulebook):
- LCP ≤ 2.0s (4G), CLS ≤ 0.05, INP ≤ 200ms.
- Category/detail pages SSR-rendered; images `loading="lazy"` + AVIF/WebP + explicit width/height.
- Preload hero image + font subset.
- No client-side redirects on indexable routes.

---

## 10. Future-Ready AI Features (feature-flagged, Phase 2+)

| Feature                  | Trigger                                     | Model / Cost control                     |
|--------------------------|---------------------------------------------|------------------------------------------|
| AI Generated Meta        | Vendor onboards; blog author saves draft    | Gemini Flash via AI Gateway; cached      |
| AI Blog Assistant        | Author "Draft with AI" button               | Gemini Pro; human review mandatory       |
| AI Keyword Suggestions   | Vendor SEO tab; blog editor                 | Pulls trending terms from search_log     |
| AI Internal Linking      | Nightly job on new/updated posts            | Entity linker + embeddings; auto-PR queue|
| AI Review Reply Drafts   | Vendor inbox                                | Templates + Flash; vendor edits + sends  |
| Semantic Search          | `/search` semantic mode toggle              | pgvector + Gemini embed-004              |

All AI outputs are drafts by default — never auto-published to public pages.

---

## 11. Measurement

- GSC + Bing Webmaster verified via meta tag in root `head()`.
- Weekly rollup `seo_metrics_daily` (impressions, clicks, avg position, CTR per URL cluster).
- AI-referrer tracking: parse `Referer` + UA for `chat.openai.com`, `perplexity.ai`, `gemini.google.com`, `copilot.microsoft.com` → `ai_referrals` table → dashboard.
- Rank tracking for top 100 keywords (Semrush connector Phase 2).

---

## 12. MVP Cut-Line

**In Phase 1 (ship):**
- URL architecture + slug redirects
- Shared `buildSeo()` + head() on all public routes
- JSON-LD: Organization, WebSite, LocalBusiness, ItemList, Breadcrumb, FAQPage, Article, Offer, Event
- Sitemap index (core + merchants + blog + offers) + robots.txt
- Category + Category×Area + "Best of" programmatic pages
- AnswerBlock on every commercial + blog page
- Blog with TOC, FAQ, related posts, entity linker
- `/llms.txt` + `/llms-full.txt` + `/api/public/*.json`
- GSC / Bing verification

**Deferred:**
- pgvector semantic search
- AI meta / blog / linking automation (behind flags)
- Multi-city rollout (data-only; no code)
- Rank tracking dashboard

---

## 13. Pre-Build Checklist

- [ ] URL patterns approved + slug redirect table designed
- [ ] `buildSeo()` API signed off (inputs, outputs, per-type templates)
- [ ] Category → LocalBusiness subtype map complete
- [ ] AnswerBlock component spec (visible + `speakable` schema)
- [ ] Sitemap partition strategy + rebuild cron endpoint
- [ ] robots.txt AI crawler allowlist confirmed
- [ ] Blog schema (posts, categories, tags, authors, FAQ, TOC) finalized
- [ ] Programmatic landing thresholds (≥5 listings) enforced
- [ ] llms.txt / llms-full.txt generator spec
- [ ] Public JSON endpoints (search, merchant, category) spec + rate limits
- [ ] GSC + Bing verification tokens added to secrets
- [ ] Perf budgets wired to CI for new routes

Ready to start Phase 1 SEO scaffolding when you approve.

---

# Analytics & Reporting Architecture (Lightweight)

Goal: one event pipeline → pre-aggregated rollups → three role-scoped dashboards (Admin, Vendor, Customer-lite). No third-party analytics dependency for core KPIs; GA4/Umami stay for marketing-only.

Guiding principles:
- **One events table, many views.** All app signals write to `events` (append-only). Dashboards read from nightly + hourly rollups, never raw events.
- **Funnel-first, not vanity-first.** Every module ships Impressions → Engagement → Lead/Order → Revenue. No orphan counters.
- **Pre-aggregated.** Dashboards query rollup tables (≤50ms). Raw events kept 90d hot, then archived.
- **Role-scoped by RLS.** Vendor sees only own merchant IDs; City Admin sees own city; Super Admin sees all.
- **Real-time only where it matters.** Overview tiles (today's orders, new leads) use Postgres LISTEN/realtime; historical charts poll rollups.

---

## 1. Event Model (single spine)

```text
events (
  id, occurred_at, event_name, actor_type, actor_id,
  merchant_id, listing_id, city_id, vertical,
  session_id, device, referrer, utm jsonb,
  props jsonb
)
```

Canonical event names (fixed registry, versioned):
- Discovery: `page_view`, `search_performed`, `filter_applied`, `listing_impression`
- Engagement: `listing_view`, `profile_view`, `photo_view`, `call_click`, `whatsapp_click`, `website_click`, `direction_click`, `share_click`, `save_toggle`
- Commerce: `add_to_cart`, `cart_abandoned`, `checkout_started`, `order_placed`, `order_paid`, `order_cancelled`, `refund_issued`
- Bookings: `booking_requested`, `booking_confirmed`, `booking_completed`, `booking_cancelled`, `visit_scheduled`
- Jobs/Property: `job_view`, `job_saved`, `job_applied`, `property_view`, `property_contact`, `property_saved`
- Vendor: `lead_created`, `lead_replied`, `review_posted`, `listing_published`
- Auth: `signup`, `login`, `otp_sent`

Rules: fixed enum; new events require a migration + docs entry. `props` holds vertical-specific extras only. PII never in `props`.

---

## 2. Storage & Rollup Strategy

Layers:
1. **`events`** — append-only, partitioned monthly, 90d hot retention → cold storage after.
2. **Hourly rollups** — `stats_hourly_{scope}` refreshed every 5 min via cron on `/api/public/rollups/hourly`.
3. **Daily rollups** — `stats_daily_{scope}` refreshed nightly at 02:00 IST.
4. **Realtime tiles** — direct COUNT over last 24h with covering index (`idx_events_recent`).

Rollup tables (all keyed by `date`, `city_id`, and scope id):
- `stats_daily_platform` — users, vendors, listings, orders, gmv, commission, refunds
- `stats_daily_merchant` — per merchant: impressions, views, calls, whatsapp, website, leads, orders, revenue
- `stats_daily_listing` — per listing: impressions, views, ctr, saves, conversions
- `stats_daily_category` — per (vertical, category, city): views, orders, top merchants
- `stats_daily_search` — top queries, zero-result queries, click-through

Refresh strategy: incremental (only touched date+scope tuples) — full rebuild only for schema migration.

---

## 3. Dashboards (three surfaces, one component library)

All dashboards share `<KpiTile>`, `<TrendChart>`, `<FunnelStrip>`, `<TopList>`, `<DateRangePicker>`, `<ExportMenu>`.

### 3.1 Admin Dashboard

Home (queue-first, KPIs second):
- Approval queues (vendors, listings, refunds, reports) — realtime counts.
- Today tiles: New Users, Active Users (24h), New Vendors, Orders, GMV, Commission, Refunds.
- 30d trend: GMV, Orders, Signups, Active Vendors.
- Top: cities, categories, vendors, listings.
- Health: failed payments, webhook failures, error rate.

City Admin: same view auto-filtered to their `city_id` (RLS).

### 3.2 Vendor Dashboard

Home:
- Today: profile views, listing views, calls, WhatsApp, leads, orders, revenue.
- 30d funnel: Impressions → Views → Contact clicks (call+wa+web) → Leads → Orders → Revenue with conversion % between each step.
- Top listings (by views, by conversion, by revenue).
- Response health: avg lead reply time, unreplied leads.
- Vertical-specific block (auto-picked by merchant vertical):
  - Shop/Marketplace: best-selling products, wishlist count, cart-abandonment %.
  - Service: booking requests, completed, cancelled, top categories.
  - Property: contact requests, visits scheduled, saved count.
  - Jobs: views, applications, saved.
  - Restaurant: reservations, popular items, peak hours.

Sub-pages: Listings analytics, Orders/Bookings analytics, Reviews analytics, Marketing (offer/coupon performance).

### 3.3 Customer-lite (Phase 2)
Simple "your activity" — saved items, orders, wallet — read from own rows, no rollups needed.

---

## 4. Reports & Exports

Date ranges: Today, Yesterday, Last 7d, Last 30d, MTD, QTD, YTD, Custom.

Report types (shared engine, driven by `report_definition` config):
- Sales report (vendor + admin)
- Orders report
- Bookings report
- Commission & payout report (admin + vendor)
- Refund report
- Traffic report (per listing/category)
- Lead report (vendor)

Exports:
- **CSV** — server-streamed from rollup query, immediate.
- **Excel (xlsx)** — same query, styled headers, one sheet per section.
- **PDF** — server-rendered summary (KPI grid + top-5 tables + trend chart PNG), branded footer. Heavy; queued via `/api/public/exports/enqueue` → email link when ready.

Rules: exports respect RLS scope (vendor cannot export other merchants). Max range 366 days. Rate-limited (10/hour/user). Every export logged in `export_audit`.

---

## 5. Real-Time & Performance

- Overview tiles use Supabase Realtime on `stats_hourly_merchant` (vendor) and `stats_hourly_platform` (admin) — updates within 5 min.
- Charts SSR the initial payload from rollups (≤200ms TTFB budget).
- No dashboard query touches `events` directly.
- Covering indexes on rollup tables (`date, city_id, scope_id`).
- Client charts use Recharts with virtualized top-lists; skeleton loaders under 100ms.

---

## 6. Security & Privacy

- RLS on every rollup table using `merchant_members` (vendor) and `has_role` (admin).
- No PII in events (`actor_id` is opaque uuid; no email/phone in `props`).
- IP hashed with daily salt for unique-visitor counts; raw IP never stored.
- DND / consent respected — anonymous mode disables `actor_id` linking.
- Export audit + rate limits (see §4).

---

## 7. Instrumentation Discipline

- Single `track(event, props)` helper — no ad-hoc DB inserts.
- Server events emitted from server functions (order placed, refund) — never trusted from client.
- Client events (impressions, clicks) batched (5s / 20 events) → `/api/public/events/ingest` with HMAC session token.
- Impression events sampled at 25% on high-traffic pages (weight applied in rollups).
- Event registry lives in `analytics/events.ts` with Zod schemas per event.

---

## 8. Future-Ready (Phase 2+, feature-flagged)

| Feature | How | Cost control |
|---|---|---|
| AI Business Insights | Weekly Gemini Flash summary over vendor rollups → "3 things to fix" | 1 call/vendor/week |
| Sales Forecast | Prophet-style linear model on 90d GMV per merchant | Nightly batch |
| Growth Prediction | Cohort retention + churn score for admin | Nightly batch |
| Smart Recommendations | "Raise price", "Add photos", "Reply faster" — rule engine + AI reasoning | Deterministic rules first, AI reasoning behind flag |
| Anomaly alerts | Z-score on daily rollups → WhatsApp/email | Server-side, no per-user cost |

All AI outputs are advisory drafts; no auto-actions.

---

## 9. MVP Cut-Line

**Ship in Phase 1:**
- `events` table + `track()` helper + server-side critical events
- `stats_daily_platform`, `stats_daily_merchant`, `stats_daily_listing`
- Admin overview + Vendor overview (KPIs, 30d trend, top lists, funnel)
- CSV + Excel export
- Date range picker (Today → 90d)
- Realtime tiles for today's counts

**Defer:**
- PDF exports (queue infra)
- Hourly rollups (5-min freshness)
- Search analytics dashboard
- Cohort/retention views
- AI insights, forecasting, anomaly alerts
- Third-party (GA4/Umami) — only if marketing team asks

---

## 10. Pre-Build Checklist

- [ ] Event registry (names + Zod schemas + owner) approved
- [ ] `events` table + monthly partition + retention job
- [ ] Rollup tables + refresh functions + cron endpoints
- [ ] RLS policies on all rollup tables (vendor scope, city scope, admin)
- [ ] `track()` client helper + `/api/public/events/ingest` with HMAC + rate limit
- [ ] Server-side critical event emission (orders, payments, refunds, leads)
- [ ] Shared dashboard component library (KpiTile, TrendChart, FunnelStrip, TopList, DateRangePicker, ExportMenu)
- [ ] Admin overview + Vendor overview specs signed off
- [ ] Export engine (CSV/Excel) + audit log + rate limits
- [ ] Performance budget (dashboard TTFB ≤ 200ms) wired to CI
- [ ] PII audit — no email/phone/IP in events

Ready to start Phase 1 analytics scaffolding when you approve.

---

# Platform Settings & Configuration Architecture (Lightweight)

Goal: one centralized, versioned, cache-backed settings spine that powers every module — no hardcoded config, no scattered "constants" files, zero code changes for common ops tasks (add a category, tweak commission, toggle a module, rotate a key).

Guiding principles:
- **Config-as-data.** Every knob lives in a database row, not code. Code reads a typed `settings.get(key)` API.
- **Namespaced key/value + typed taxonomies.** `platform_settings` (KV) for scalars/JSON. Dedicated tables for taxonomies (categories, plans, commissions, cities) that need FKs and RLS.
- **Cached + versioned.** In-memory + edge cache, invalidated by `settings_version` bump. Every change writes to `settings_audit`.
- **Scoped overrides.** Global → City → Vendor → per-Listing (last one wins). Same resolver for commission, feature flags, subscription limits.
- **Super Admin only.** All writes gated by `has_role('super_admin')` (or `city_admin` for city-scoped subset). Every read is public-safe (secrets redacted).

---

## 1. Storage Model

```text
platform_settings (key TEXT PK, value JSONB, scope, scope_id, is_secret, updated_by, updated_at)
settings_audit    (key, old_value, new_value, actor_id, changed_at, reason)

-- Taxonomies (typed, FK-backed)
cities            (id, slug, name, state, country, timezone, is_active, launch_date)
areas             (id, city_id, slug, name, lat, lng)
categories        (id, vertical, parent_id, slug, name, icon, sort, is_active, seo jsonb)

-- Commercial config
subscription_plans (id, code, name, price_inr, billing_cycle, is_active, limits jsonb, features jsonb)
commission_rules  (id, scope, scope_id, category_id nullable, vertical, percent, flat_fee, effective_from, effective_to)

-- Feature control
feature_flags     (key PK, enabled bool, rollout_percent, allowed_cities[], allowed_roles[], updated_at)
```

`platform_settings.scope` ∈ `global | city | vendor`. Resolver merges in that order.

---

## 2. Settings Namespaces (all under `platform_settings`)

| Namespace | Example keys |
|---|---|
| `brand.*` | `brand.name`, `brand.logo_url`, `brand.favicon_url`, `brand.tagline` |
| `contact.*` | `contact.email`, `contact.phone`, `contact.address`, `contact.whatsapp` |
| `social.*` | `social.instagram`, `social.facebook`, `social.youtube`, `social.x` |
| `locale.*` | `locale.default_country=IN`, `locale.default_currency=INR`, `locale.default_timezone=Asia/Kolkata`, `locale.default_lang=en`, `locale.supported_langs=[en,hi]` |
| `payments.*` | `payments.gateway=razorpay`, `payments.settlement_cycle_days=2`, `payments.min_payout_inr=500`, `payments.tax.gst_percent=18`, `payments.invoice.prefix`, `payments.invoice.footer` |
| `comm.*` | `comm.email_provider=lovable`, `comm.sms_provider=msg91`, `comm.wa_provider=msg91`, `comm.push_provider=fcm`, `comm.sender_name`, `comm.reply_to` |
| `seo.*` | `seo.default_title_suffix`, `seo.default_description`, `seo.default_og_image`, `seo.robots_extra`, `seo.schema.org_name`, `seo.schema.org_logo` |
| `security.*` | `security.otp.length=6`, `security.otp.ttl_sec=300`, `security.otp.max_per_hour=5`, `security.pw.min_len=8`, `security.pw.require_mixed=true`, `security.login.max_attempts=5`, `security.login.lockout_min=15`, `security.session.ttl_min=60`, `security.session.refresh_days=30`, `security.2fa.enabled=false` |
| `ops.*` | `ops.maintenance_mode=false`, `ops.maintenance_message`, `ops.status_page_url` |
| `ai.*` | `ai.enabled=true`, `ai.model.default`, `ai.monthly_budget_inr`, `ai.features.meta_gen=false` |
| `integrations.*` | opaque handle per integration, actual secrets live in Lovable Secrets |

Secrets never stored in `platform_settings` — only a boolean `is_configured` flag + Lovable Secret name reference. The Settings UI shows "Configured / Not configured" and links to the secret form.

---

## 3. Feature Toggles

`feature_flags` is the single source for module on/off:

```text
modules.marketplace, modules.qcommerce, modules.services, modules.property,
modules.rentals, modules.buysell, modules.restaurants, modules.jobs,
modules.events, modules.blog, modules.offers
```

Rules:
- Every module route + nav item checks `flags.isEnabled('modules.X', { city, role })` — hidden when off, 404 when accessed.
- `rollout_percent` for gradual launches (hash on user_id).
- `allowed_cities[]` for city-by-city rollout (empty = all).
- `allowed_roles[]` for staff-only previews.
- All flag reads client-side come from a single SSR-hydrated `<FeatureFlagsProvider>` — no round-trips.

---

## 4. Subscription Plans

Plans defined as rows, not enums. Each plan carries:

```jsonc
{
  "limits": {
    "listings": 5, "featured_listings": 0, "products": 20, "services": 5,
    "staff": 1, "photos_per_listing": 5, "leads_per_month": 50
  },
  "features": {
    "analytics": "basic",     // none | basic | advanced
    "crm": false,
    "whatsapp_inbox": false,
    "ai_replies": false,
    "priority_support": false
  }
}
```

Ships: `free`, `basic`, `premium`, `enterprise`. Plan changes never touch code — vendor sees updated limits on next request. Enforcement lives in one `entitlements.check(merchantId, action)` helper called by every write path (add listing, invite staff, etc.).

---

## 5. Commission Rules (scoped resolver)

Precedence (most specific wins):
1. Vendor override (`scope='vendor'`, `scope_id=merchant_id`)
2. Category rule (`category_id` set)
3. Vertical rule (`vertical` set)
4. Global default (`scope='global'`)

Each rule has `percent`, optional `flat_fee`, and `effective_from/to` for scheduled changes. Historical orders always use the rule active at `order.created_at` (immutable — stored on the order row).

---

## 6. Localization & Taxonomies

- `cities` seeded with Raipur only for MVP; Super Admin adds new cities (no code change).
- `areas` per city — used by URL slugs, listing address, near-me search.
- `categories` per vertical, 2-level (parent/child) max — drives navigation, SEO landing pages, commission scoping.
- Language: `en` default, `hi` scaffolded (i18n keys wired, translations Phase 2).
- Currency + timezone: single value MVP (INR / IST); resolver ready for per-city override.

---

## 7. Settings Resolver & Caching

```text
settings.get(key, { city?, vendor? }) → typed value
flags.isEnabled(key, ctx) → bool
entitlements.check(merchantId, action) → { allowed, reason, upgrade_to? }
commission.for(order) → { percent, flat_fee, rule_id }
```

Cache strategy:
- Server: in-memory LRU per worker, TTL 5 min, hard-invalidated when `settings_version` (single row in `platform_meta`) bumps on any write.
- Client: SSR-injected snapshot in root loader (`__root.tsx`) → available synchronously in every component.
- Realtime bump via Supabase Realtime channel `settings_version` — dashboards refresh without reload.

---

## 8. Admin Settings UI (one shell, sectioned)

Single `/admin/settings` page, left nav = sections above (General, Localization, Categories, Commission, Plans, Payments, Communication, SEO, Security, Features, Integrations, Maintenance). Each section is a form driven by a shared `<SettingsSection schema={zod}>` component — no bespoke pages. Every save:
1. Zod validates.
2. Writes to `platform_settings` (or typed table).
3. Bumps `settings_version`.
4. Appends `settings_audit` with actor + reason.
5. Shows toast + diff preview.

Preview mode: "Save as draft" for risky settings (SEO defaults, commission) with 24h staging before promote.

---

## 9. Maintenance Mode

`ops.maintenance_mode=true` → root middleware returns 503 with `ops.maintenance_message`, except for `/admin/*` and `/api/public/health`. Vendor + customer sessions preserved; auto-recovers when flag flipped.

---

## 10. Security & Audit

- Writes: Super Admin only; City Admin gets scoped subset (own city settings, own city categories/areas, city-scoped flags).
- RLS on every settings/taxonomy table.
- `settings_audit` immutable, exportable, retained 3 years.
- Secret rotations logged (metadata only, never the value).
- Rate-limited: 30 setting writes / admin / hour.

---

## 11. MVP Cut-Line

**Ship in Phase 1:**
- `platform_settings` KV + resolver + SSR snapshot + audit
- `cities`, `areas`, `categories` tables + seed for Raipur
- `subscription_plans` (free + basic) + `entitlements.check`
- `commission_rules` with global + category scope
- `feature_flags` with module toggles (all modules default off except Phase 1 set)
- Admin Settings UI: General, Localization, Categories, Commission, Plans (view-only), Features, Maintenance
- Secret references (payments, SMS, WA) — actual values via Lovable Secrets
- SEO defaults + robots/sitemap generators reading from settings

**Defer:**
- Vendor-specific commission overrides
- Multi-language translations (i18n keys ship; strings later)
- Per-city settings overrides UI (resolver ready)
- Draft/staging for settings
- 2FA, advanced password policy
- AI configuration UI (flags ship; UI later)

---

## 12. Pre-Build Checklist

- [ ] Settings namespace + key registry approved (with Zod schema per key)
- [ ] `platform_settings` + `settings_audit` + `platform_meta.settings_version` migration
- [ ] Taxonomy tables (`cities`, `areas`, `categories`) with slugs + RLS
- [ ] `subscription_plans` + `commission_rules` + `feature_flags` migrations
- [ ] `settings.get` / `flags.isEnabled` / `entitlements.check` / `commission.for` helpers
- [ ] SSR snapshot injection in `__root.tsx` loader
- [ ] Realtime `settings_version` channel wired
- [ ] Shared `<SettingsSection>` form component
- [ ] RLS + rate limits + audit on all writes
- [ ] Maintenance-mode middleware
- [ ] Secret reference pattern (name-only, value via Lovable Secrets) documented
- [ ] Seed data: Raipur city + areas + Phase-1 categories + free/basic plans + default commission

Ready to start Phase 1 settings scaffolding when you approve.

---

# Performance, Security & System Architecture (Lightweight)

Goal: a single, boring, boring-on-purpose architecture that runs the whole platform on Lovable Cloud (Supabase + edge Workers + TanStack Start) with predictable p95 latency, defense-in-depth, and clean seams for multi-city, mobile app, and public API without a rewrite.

Guiding principles:
- **Edge-first SSR + RLS-first data.** All reads/writes flow through the same auth-attached client; RLS is the security floor.
- **Rollups over raw queries.** Dashboards never touch event tables.
- **Queues are decoupled, idempotent, retryable.** Every side-effect (email/SMS/WA/notification/image) is a job, not an inline call.
- **Observability by default.** Structured logs + audit trails + health endpoints ship with Phase 1.
- **Everything modular via feature flags + config.** Multi-city, i18n, public API are data flips, not rewrites.

---

## 1. System Topology

```text
 Client (React 19, TanStack Start, PWA)
   │  HTTPS
   ▼
 Edge Worker (Cloudflare, TanStack SSR + server routes + server fns)
   │       │            │
   │       │            └─► Lovable AI Gateway (Gemini/Claude via LOVABLE_API_KEY)
   │       └─► External providers (Razorpay, MSG91, Lovable Emails)
   ▼
 Supabase (Postgres + Auth + Storage + Realtime + pg_cron + pgvector)
   │
   └─► Rollup jobs, backups, WAL
```

One repo, one deploy. External services isolated behind interface modules (`PaymentProvider`, `WhatsAppProvider`, `SmsProvider`, `AiProvider`) — swappable without touching call sites.

---

## 2. Performance

### Rendering
- SSR for all indexable + first-visit routes (home, category, detail, blog).
- CSR/streaming for dashboards + authed inboxes.
- Route-level code splitting (TanStack auto); no exports of component functions.
- Skeleton loaders < 100ms; suspense boundaries per data island.

### Bundle & assets
- JS budgets (CI-enforced): Home ≤ 180KB, Category ≤ 200KB, Detail ≤ 220KB gzip.
- CSS budget ≤ 40KB per route.
- Fonts: 1 family (Inter) + 1 display (Playfair) — WOFF2 subsets + `font-display: swap`, preload only above-the-fold weights.
- Images: AVIF/WebP via Cloudflare Image Resizing, `srcset` + `sizes`, explicit width/height, `loading="lazy"` below fold, `fetchpriority="high"` + `<link rel="preload">` for LCP.
- No layout shift: reserve space for cards, ratings, ads (CLS ≤ 0.05).

### Data loading
- Loaders + TanStack Query (`ensureQueryData` + `useSuspenseQuery`).
- Pagination default: cursor-based (`?cursor=…&limit=20`) for lists → stable, index-friendly.
- Infinite scroll on feed-like surfaces (Offers, Search) with `IntersectionObserver`; "Load more" button as accessible fallback.
- Prefetch on link hover/focus (`preload: 'intent'`).
- Debounce search input 250ms; abort in-flight via `AbortController`.

### Caching layers
| Layer | What | TTL |
|---|---|---|
| Browser | Static assets, hashed | 1 year immutable |
| Browser | HTML shell | `no-store` (SSR fresh) |
| Edge | Category/blog HTML | 60s stale-while-revalidate 5m |
| Edge | `/api/public/*.json` (search, merchant, category) | 60s SWR 10m |
| Server LRU | Settings, feature flags, taxonomies | 5m, invalidated by `settings_version` |
| Client | TanStack Query | route-dependent |

### Database
- Every FK indexed. Composite indexes for hot filters: `(city_id, category_id, is_active, rating DESC)`, `(merchant_id, created_at DESC)`, `(city_id, area_id, category_id)`.
- GIN on `search_doc.tsv` (FTS), `pg_trgm` on `name`, GIST on `geom` (PostGIS).
- Partial indexes for `is_published=true`, `is_verified=true`.
- Rollups (`stats_daily_*`) always keyed by `(date, city_id, scope_id)` — covering indexes.
- Statement timeout 5s (10s for admin exports). Connection pooling via Supabase pgbouncer transaction mode.
- p95 targets: read ≤ 100ms, write ≤ 200ms, search ≤ 200ms.

### API optimization
- Return only projected columns via typed selectors — never `select('*')` on hot paths.
- Batch reads with `.in()`; N+1 caught in code review + query logger.
- ETag on `/api/public/*.json` for conditional GET.
- Compression: brotli (edge default), gzip fallback.

---

## 3. Security

### AuthN
- Supabase Auth: Mobile OTP (primary, Tier-2 fit) + Google + email/password.
- OTP: 6 digits, 5 min TTL, 5 attempts/hour/phone, sliding lock 15 min after 5 fails, HMAC-signed to prevent enumeration.
- Sessions: 1h access JWT + 30d rotating refresh, httpOnly + Secure + SameSite=Lax cookies via SSR.
- `getUser()` (server-validated) for any trust decision; `getSession()` only for bearer attachment.
- HIBP password check enabled; min 8 chars, mixed case + digit.

### AuthZ
- Roles: `customer`, `vendor_owner`, `vendor_staff`, `delivery_partner`, `city_admin`, `super_admin` — stored in `user_roles` (never on profile).
- `has_role(uid, role)` SECURITY DEFINER; all RLS references it.
- Merchant staff scoped via `merchant_members(merchant_id, user_id, role)` — RLS joins on this.
- Public reads (listings, blog) via narrow `TO anon SELECT` policies on projected columns only.

### API security
- All writes behind `createServerFn` + `requireSupabaseAuth` or a server route with explicit signature/HMAC verification.
- Zod validation on every input (`inputValidator`); reject unknown keys.
- CSRF: SameSite=Lax cookies + server-fn RPC (custom content-type) blocks cross-origin form posts; explicit CSRF token for any raw HTML form.
- XSS: React escaping by default; `DOMPurify` for any user-supplied HTML (blog comments deferred); CSP header (`default-src 'self'; img-src https: data:; script-src 'self' 'nonce-…'`).
- SQL injection: Supabase client parameterizes; ban raw `.rpc()` string concat in code review.
- Clickjacking: `X-Frame-Options: DENY` for authed routes.
- Headers baseline: HSTS, X-Content-Type-Options, Referrer-Policy `strict-origin-when-cross-origin`, Permissions-Policy.

### Rate limiting
Token bucket per identity+action, stored in `rate_limits` table (or KV):
| Action | Limit |
|---|---|
| OTP send | 5 / phone / hour, 20 / IP / hour |
| Login attempt | 10 / IP / min |
| Review post | 3 / user / merchant / day |
| Lead / claim | 5 / user / hour |
| Search | 60 / user / min |
| Public API (`/api/public/*`) | 60 / IP / min |
| Export | 10 / user / hour |
| Settings write | 30 / admin / hour |

### Audit & abuse
- `admin_audit_log` (every admin write, immutable, 3y retention).
- `security_events` (login, OTP fail, permission denied, rate-limited) → alerts via WhatsApp/email on threshold breach.
- Content abuse: report queue + shadow-hide, image safety scan on upload (Phase 2).
- Secrets in Lovable Secrets only; never in code, `.env`, or `platform_settings`.

---

## 4. File Storage (Supabase Storage)

Buckets:
| Bucket | Public | Purpose | Max size |
|---|---|---|---|
| `avatars` | public | user avatars | 2 MB |
| `merchant-logos` | public | business logos | 2 MB |
| `listing-photos` | public | product/service/property images | 8 MB |
| `blog-media` | public | blog covers + inline | 8 MB |
| `documents` | **private** | KYC, GST cert, invoices | 10 MB |
| `exports` | **private** | generated CSV/XLSX/PDF | 25 MB |

Rules:
- Client uploads via signed URLs (never direct with service role).
- Server-side: MIME + magic-byte check, dimension check, reject SVG on public buckets.
- On upload → enqueue `image.process` job: strip EXIF, generate AVIF/WebP variants (thumb/card/hero), store paths in `media_assets`.
- RLS on `storage.objects`: writer must own `merchant_id`; readers per bucket policy.
- CDN: Cloudflare in front of Storage; 1y immutable cache with content-hash paths.

---

## 5. Background Jobs (queues)

Simple, Postgres-native queue via `pg_boss` (or a `jobs` table + pg_cron worker on Phase 1) — no extra infra.

Job types:
- `email.send`, `sms.send`, `wa.send`, `push.send`
- `notification.dispatch` (fan-out to channels via router)
- `image.process` (variants + EXIF strip)
- `search.reindex` (per merchant/listing)
- `rollup.hourly`, `rollup.daily`
- `sitemap.rebuild`, `llmstxt.rebuild`
- `settlement.compute`, `payout.disburse`
- `export.generate` (CSV/XLSX/PDF)
- `cleanup.expired_otp`, `cleanup.old_events`

Contract for every job:
- Idempotency key (natural, e.g. `order_id+event`).
- Exponential backoff (30s, 2m, 10m, 1h, 6h) up to 5 attempts.
- Dead-letter table after max attempts → admin alert.
- Priority levels: `critical` (OTP, payment) / `default` / `low` (rollups, exports).
- Per-tenant concurrency cap to prevent noisy neighbors.

---

## 6. Error Handling & Observability

### Client
- Global error boundary + per-route `errorComponent` + `notFoundComponent`.
- Friendly pages: 404 (search + popular categories), 500 (retry CTA + status link), 403, 429.
- Errors reported via a `logs.error` server fn (no third-party dep in Phase 1); Sentry integration slot ready.

### Server
- Structured logs: `ts, level, request_id, actor_id, route, latency_ms, status, error_code, msg`.
- Every request tagged with `x-request-id`; propagated to logs + client toast on error.
- `activity_log` (user-facing actions: created listing, replied to review, updated profile) — 90d retention.
- Provider errors mapped to internal error codes; raw provider payloads never leaked to client.

### Health endpoints (public, unauthenticated, rate-limited)
- `/api/public/health` — { app, db, storage, queue, providers } → 200/503.
- `/api/public/health/db` — connection + simple query latency.
- `/api/public/health/queue` — depth per priority.
- Status page (Phase 2) reads these.

---

## 7. Backup & Recovery

- **Database:** Supabase automated daily backups + 7d PITR (upgrade to 14d Phase 2). Monthly manual snapshot exported to cold storage (S3-compatible) via `pg_dump` job.
- **Storage:** cross-region replication (Supabase-managed) + weekly manifest exported for reconciliation.
- **Config:** `platform_settings` + `settings_audit` are part of DB backup; verified by restore drill quarterly.
- **Restore runbook:** documented in `.lovable/runbooks/restore.md` — RPO ≤ 24h, RTO ≤ 4h.
- **DR drill:** quarterly restore-to-staging; sign-off logged.

---

## 8. Monitoring & Alerting

- Uptime: external ping on `/api/public/health` every 60s.
- Metrics captured to `sys_metrics` (5-min rollup): p50/p95 latency per route cluster, error rate, queue depth, DB active connections, cache hit ratio.
- Alerts (WhatsApp + email to on-call):
  - Error rate > 2% for 5 min
  - p95 latency > 800ms for 10 min
  - Queue depth > 1000 or lag > 15 min
  - Health endpoint 503
  - Payment webhook failure > 3 in 10 min
  - Auth failure spike (possible attack)
- Weekly ops digest auto-generated from `sys_metrics` + `security_events`.

---

## 9. Future-Ready Seams

| Capability | Ready because |
|---|---|
| **Multi-city** | `city_id` on every row; taxonomies + settings scoped; feature flag `modules.*` supports `allowed_cities[]`; disabled by default outside Raipur |
| **Multi-language** | i18n keys wired (`en` shipped, `hi` scaffolded); `locale.*` settings; URL structure can accept `/hi/…` prefix without route rewrites |
| **Mobile app** | Same server fns + `/api/public/*` JSON already power web; add mobile OAuth client id + push tokens table; UI shell shared via React Native (Phase 3) |
| **Public API** | `/api/public/*` pattern established; add API-key table + per-key rate limits + docs (Phase 2) |
| **AI services** | Lovable AI Gateway wired behind `AiProvider` interface; feature-flagged endpoints; budget cap in `ai.monthly_budget_inr` |

---

## 10. MVP Cut-Line

**Ship in Phase 1:**
- SSR + code splitting + image pipeline (Cloudflare resize) + CI perf budgets
- Cursor pagination + prefetch + query cache
- Full RLS + `has_role` + role-scoped server fns
- OTP + Google + email/pw auth with HIBP + rate limits
- CSP + secure headers + Zod on all inputs
- Storage buckets + signed uploads + image.process job + EXIF strip
- Postgres-native job queue + email/SMS/WA/notification/rollup jobs
- Structured logs + activity_log + admin_audit_log + health endpoints
- Daily DB backups + documented restore runbook
- External uptime ping + basic alert rules

**Defer:**
- Sentry / OpenTelemetry (slots ready)
- Public API keys + docs portal
- Status page UI
- pgvector semantic search
- Full i18n content translation
- Mobile app shell

---

## 11. Pre-Build Checklist

- [ ] Perf budgets wired to CI (bundle size + Lighthouse)
- [ ] Cloudflare image resize configured with allow-listed hosts
- [ ] Index inventory approved for hot query patterns
- [ ] RLS policy matrix reviewed per table (public/authenticated/role-scoped)
- [ ] Rate-limit table + helper + per-action config
- [ ] CSP + security headers middleware
- [ ] Storage buckets created via tool + upload policies + `image.process` job
- [ ] Job queue schema + worker + dead-letter + retry policy
- [ ] Structured logger + request-id middleware
- [ ] `admin_audit_log`, `activity_log`, `security_events` tables + RLS
- [ ] Health endpoints + external uptime monitor
- [ ] Backup verification + restore runbook drafted
- [ ] Alerting recipients + thresholds signed off
- [ ] Provider interfaces (`Payment`, `Sms`, `WhatsApp`, `Ai`) documented
- [ ] Multi-city / i18n / public-API seams verified (data-only flips)

Ready to start Phase 1 platform scaffolding when you approve.

---

# Testing, QA & Deployment Strategy (Lightweight)

Goal: catch regressions cheaply, gate releases automatically, ship confidently from a small team. Test where bugs actually happen (server fns, RLS, checkout, OTP, search) — skip snapshot-heavy UI tests that break on every design change.

Guiding principles:
- **Test pyramid, weighted for a marketplace:** many unit tests on server logic, focused integration on RLS/queues/payments, small E2E suite covering the 8 critical journeys.
- **Every merge is releasable.** Trunk-based, feature-flagged, no long-lived branches.
- **Three environments only:** Dev (Lovable preview) → Staging (mirror + test tenant) → Production. No hand-copied config between them.
- **Automation over ceremony.** CI gates + smoke tests + health probes replace manual QA sign-off for routine changes.

---

## 1. Test Pyramid

| Layer | Tool | What it covers | Target count Phase 1 |
|---|---|---|---|
| Unit | Vitest | Pure fns: pricing, commission, formatINR, slug, entitlements, rate-limit, Zod schemas | 200+ |
| Component | Vitest + Testing Library | ListingCard, forms, AnswerBlock, FunnelStrip | 40+ |
| Integration | Vitest + Supabase test container | RLS policies, server fns, `has_role`, `entitlements.check`, job handlers, webhook verifiers | 60+ |
| Contract | Vitest | Provider interfaces (Payment/SMS/WA/Ai) against mock + record/replay | per provider |
| E2E | Playwright | 8 critical user journeys (see §3) | 8 flows |
| Perf | Lighthouse CI + k6 smoke | Bundle size, LCP/CLS/INP, API p95 | per PR + nightly |
| Security | `security--run_security_scan` + npm audit + Semgrep | RLS gaps, secret leaks, deps, XSS patterns | every PR |

RLS tests are non-negotiable — one per policy, asserting anon / wrong-role / right-role.

---

## 2. Functional Coverage Matrix

| Area | Critical paths |
|---|---|
| Auth | OTP send/verify/expire/rate-limit; Google OAuth; email/pw + HIBP; session refresh; logout hygiene |
| Vendor onboarding | Claim business → OTP → docs upload → admin approval → dashboard access |
| Catalog | Create/edit/publish/unpublish listing per vertical; entitlement caps (free vs basic) |
| Search | Text, filter, geo, near-me, zero-result fallback, pagination, cache invalidation on update |
| Orders | Cart → checkout → Razorpay → webhook idempotent → order visible → refund flow |
| Bookings | Request → vendor confirm → cancel → reschedule (each vertical) |
| Notifications | Router picks WA→SMS→email; suppression respected; rate-limit + dedupe |
| Payments | Amount enforced server-side; commission rule frozen on order; settlement compute; payout |
| Admin | Approvals; role scoping (city admin sees only own city); audit row written |

---

## 3. E2E Suite (Playwright, 8 flows only)

1. Anonymous browse: home → category → detail → click WhatsApp (verified deep link).
2. Customer OTP signup → save listing → view saved.
3. Vendor claim → docs → admin approve (test tenant) → publish listing.
4. Vendor creates offer → appears on category page within 60s.
5. Customer checkout → Razorpay test card → order paid → invoice downloadable.
6. Refund request → admin approves → wallet credited.
7. Search: "jewellery near me" → filter → open detail → back preserves scroll.
8. Admin: block vendor → listings hidden immediately.

Runs on: every PR (headless Chromium), nightly (Chromium + WebKit + Firefox mobile emulation).

---

## 4. UI / Responsive / Cross-Browser

- Storybook not required MVP; use Playwright screenshot diff for 6 key pages × 3 viewports (390 / 768 / 1280).
- Baseline browsers: Chromium (Chrome/Edge), WebKit (Safari iOS 16+), Firefox latest.
- Mobile-first: every E2E runs at 390×844 default.
- Dark theme deferred — Playwright skip tag ready.
- A11y: axe-core assertions on every Playwright run; block PR on new critical violations.

---

## 5. Performance Testing

- **Per-PR:** Lighthouse CI on Home, Category, Detail, Blog, Vendor Dashboard. Fail if LCP > 2.5s, CLS > 0.1, TBT > 200ms, JS bundle over budget.
- **Nightly:** k6 smoke — 50 VU × 5 min against Staging on Search, Category, Merchant Detail, Health. Fail if p95 > 500ms or error rate > 1%.
- **Weekly:** k6 load — 500 VU ramp for 15 min; dashboard captured to `perf/reports/`.
- Realtime dashboard latency measured via synthetic clicks.

---

## 6. Security Testing

- `security--run_security_scan` on every PR + weekly deep scan.
- `bun audit` / Semgrep rules in CI: forbidden patterns (`dangerouslySetInnerHTML` on user input, raw `.rpc()` concat, `select('*')` on hot paths, `service_role` in `.functions.ts` module scope).
- Manual RLS review checklist per new table.
- Auth abuse suite (Vitest): OTP replay, JWT tampering, expired token, role escalation via header spoof, IDOR on merchant IDs.
- File upload: reject SVG on public buckets, MIME sniff, oversize, path traversal.
- Secrets scan (gitleaks) on every push.

---

## 7. Error Handling QA

Verified via forced-fault E2E:
- 404 page (unknown slug) — has search + popular links.
- 500 page (server fn throws) — retry CTA, request-id shown.
- Network offline (PWA) — cached shell + retry banner.
- Razorpay webhook fail — order stays `pending`, cron retries, admin alert.
- Invalid input — Zod error surfaced inline; no stack trace leaked.
- Rate-limited — 429 with `Retry-After`; UI shows friendly countdown.

---

## 8. Environments & Data

| Env | URL pattern | DB | Purpose |
|---|---|---|---|
| Dev | Lovable preview | Cloud dev branch | Every commit; realtime preview |
| Staging | `project--<id>-dev.lovable.app` | Isolated staging DB (seeded weekly from prod anonymized dump) | UAT, nightly E2E, perf, security |
| Production | `project--<id>.lovable.app` + custom domain | Prod DB with PITR | Live |

Rules:
- Same code artifact promoted Dev → Staging → Prod (no rebuild per env).
- Env-specific config via `platform_settings` scope + Lovable Secrets — never in code.
- Test data: seeded via migration for canonical rows; Playwright creates disposable rows tagged `qa=true`, cleaned nightly.
- Prod anonymized dump for staging (PII scrubbed: phone → placeholder, email → hashed, addresses coarsened).

---

## 9. CI/CD Pipeline

```text
push → CI
 ├─ install + typecheck + lint
 ├─ unit + component tests (Vitest)
 ├─ integration tests (Supabase container + RLS)
 ├─ build + bundle-size check
 ├─ Lighthouse CI (perf budgets)
 ├─ Playwright E2E (headless Chromium, 8 flows)
 ├─ security scan + gitleaks + audit
 └─ deploy to Dev preview

merge to main → auto-deploy Staging → nightly E2E cross-browser + k6 smoke
manual promote → Production (requires green Staging + security scan clean)
```

Gates that block merge:
- Any failing test, type error, or lint error
- Bundle over budget
- Lighthouse regression > 5 points
- New critical security finding
- Missing RLS test for new public table

Feature flags let unfinished features ship dark; no long branches.

---

## 10. Release Process

- Trunk-based; PRs squash-merged with linked ticket.
- SemVer app version stamped on build; visible in footer + `x-app-version` header (helps triage).
- Migrations: forward-only, reversible where possible; tested on staging clone first; run atomically before app deploy.
- Rollback: previous artifact re-promoted (≤ 2 min); migrations rolled back via prepared down script only if strictly reversible, else forward-fix.
- Post-deploy smoke: automated hit on `/api/public/health` + login + one search + one detail page; alert on any 5xx within 10 min window.

---

## 11. Monitoring in Production (QA-owned SLOs)

- Uptime SLO: 99.5% monthly (excludes planned windows).
- API p95 ≤ 500ms, error rate < 1%.
- Payment success ≥ 98%, webhook delivery ≥ 99.9%.
- Queue lag < 5 min for `critical` priority.
- Alerts route to WhatsApp on-call channel (see Perf/Security doc §8).

---

## 12. Backup Verification

- Nightly automated: `pg_restore --list` on latest snapshot → count-check against production row counts.
- Weekly: restore to staging clone; run smoke tests; sign-off logged.
- Quarterly DR drill: full restore to isolated project, timed; RPO/RTO recorded.
- Media backup manifest reconciled weekly against `media_assets` count.

---

## 13. Launch Checklist (Go/No-Go for Production)

**Product & QA**
- [ ] All Phase-1 modules smoke-tested end-to-end on Staging
- [ ] 8 E2E flows green on Chromium + WebKit
- [ ] Zero known P0/P1 bugs; P2 triaged
- [ ] A11y: no critical axe violations on top 10 routes

**SEO / AI**
- [ ] robots.txt, sitemap.xml, llms.txt reachable
- [ ] Meta/OG/JSON-LD validated on category + detail + blog (Rich Results test)
- [ ] GSC + Bing verification live
- [ ] Canonicals self-reference; no template placeholder titles

**Performance**
- [ ] Lighthouse mobile ≥ 90 on Home/Category/Detail
- [ ] LCP ≤ 2.5s, CLS ≤ 0.05, INP ≤ 200ms verified on real device
- [ ] k6 smoke passes at target load

**Security**
- [ ] `security--run_security_scan` clean (no critical/high)
- [ ] All tables RLS-enabled with tests
- [ ] Rate limits configured; OTP abuse test passed
- [ ] Secrets audit — no keys in code; HIBP on
- [ ] CSP + security headers verified via securityheaders.com A grade

**Payments & Notifications**
- [ ] Razorpay live keys configured; webhook secret set; test purchase refunded
- [ ] MSG91 / WA templates approved; OTP + order confirmation delivered in test
- [ ] Email domain verified; from-address branded

**Data & Ops**
- [ ] Backups verified via test restore
- [ ] Health endpoints green; uptime monitor configured
- [ ] Alert recipients + on-call schedule set
- [ ] `admin_audit_log`, `activity_log`, `security_events` writing
- [ ] Analytics KPIs populating on Admin overview
- [ ] Runbooks: incident, rollback, restore, key-rotation

**Governance**
- [ ] Terms, Privacy, Refund policy live and linked
- [ ] Cookie/consent banner where required
- [ ] Vendor + user support channel (WhatsApp + email) live

---

Ready to start Phase 1 QA + deploy scaffolding when you approve.
# Raipur Deal — Engineering Rulebook

Single source of truth for every module. If a rule here conflicts with a casual convention someone brings in, this document wins. No code, no schema, no components — just the standards every future feature must pass.

---

## 1. Technology Stack (locked)

| Layer | Choice | Why locked |
|---|---|---|
| Frontend | React 19 + TanStack Start v1 (SSR on Cloudflare Workers), Vite 7 | Template default; SSR + edge for SEO & p95 |
| Styling | Tailwind v4 (`src/styles.css` tokens) + shadcn/ui + Radix | Semantic tokens = themable, a11y-correct primitives |
| State (server) | TanStack Query (canonical: `ensureQueryData` in loader + `useSuspenseQuery` in component) | Zero waterfalls, SSR-friendly |
| State (client) | React hooks + URL search params (`Route.useSearch`) | No Redux/Zustand until proven need |
| Backend | TanStack `createServerFn` (RPC) + `/api/public/*` server routes (webhooks/cron/sitemaps) | One runtime, one auth model |
| Database | Lovable Cloud (Postgres) | Managed, RLS-native |
| Auth | Lovable Cloud — email/password + Google + Phone OTP | MVP default; SAML later |
| Storage | Lovable Cloud Storage, signed URLs, per-user path policies | RLS applies to files |
| Realtime | Lovable Cloud Realtime (chat, order status) — Phase 3+ | Same platform, no new infra |
| Search | Phase 1: Postgres FTS + `pg_trgm` behind a `search/` interface. Phase 3+: Meilisearch/Typesense swap | Interface-first = zero rewrite later |
| Maps | MapLibre GL + OpenStreetMap tiles (self-costed CDN) | No Google billing; edge-friendly |
| Payments | Razorpay (primary, India) via `/api/public/webhooks/razorpay` | Local rails, UPI/cards/wallets |
| Notifications | WhatsApp Business API (MSG91 or Gupshup) primary + Web Push + transactional email (Resend) | WhatsApp is the India channel |
| Analytics | PostHog Cloud (product) + server-side event ingest via server fn | Session replay, funnels, feature flags in one |
| AI | Lovable AI Gateway (Gemini default for chat/copywriter, embeddings for search/RAG) | No key management |
| Error tracking | Bundled Lovable error reporting (already wired) | Do not add Sentry until MVP+ |
| CI | Lovable-managed builds; add GitHub Actions later for typecheck/lint/test gates | Keep bootstrap light |

**Do not introduce:** Redux/Zustand/Jotai, react-router-dom, Prisma/Drizzle, Node-only npm packages (child_process, sharp, canvas, puppeteer), styled-components/emotion, Moment.js, lodash (use native), MUI/Chakra/Ant. Any exception requires a written ADR (§8).

---

## 2. Development Standards

### Folder structure (canonical)

```text
src/
├── routes/                      # File-based routing ONLY; no src/pages/
│   ├── __root.tsx
│   ├── index.tsx
│   ├── c.$category.tsx
│   ├── n.$neighborhood.tsx
│   ├── b.$slug.tsx
│   ├── deals.tsx / deals.$slug.tsx
│   ├── _authenticated/          # Managed gate (do not author route.tsx by hand)
│   ├── _vendor/
│   ├── _admin/
│   └── api/public/*             # Webhooks, sitemaps, health, cron
├── modules/                     # Vertical logic (self-contained)
│   ├── _shared/                 # Cross-module primitives (adapters, filter DSL, geo)
│   ├── deals/ · directory/ · restaurants/ · services/ · jobs/ · events/ · commerce/ · blog/ · wallet/ · reviews/ · notifications/
│   └── <vertical>/{queries,mutations,components,hooks,schemas,*.functions.ts,*.server.ts}
├── components/
│   ├── ui/                      # shadcn primitives (do not modify)
│   ├── layout/                  # AppShell, TopBar, BottomNav, Footer
│   ├── shared/                  # ListingCard, MerchantCard, TrustCluster, FilterSheet, AnswerBlock, EmptyState, Skeletons
│   ├── forms/                   # PhoneOtpInput, AddressPicker, MediaUploader
│   └── seo/                     # JsonLd*, Breadcrumbs, OgImage helpers
├── lib/
│   ├── supabase/                # Generated clients (do not touch)
│   ├── auth/ · geo/ · search/ · format/ · analytics/ · ai/
├── hooks/                       # Cross-module hooks only
├── integrations/                # Generated (Supabase auth-middleware, client.server)
├── styles.css · router.tsx · start.ts · server.ts
```

**Placement rule (enforced by review):** used by ≥2 modules → `components/shared` or `lib/*`. Single-vertical → inside `modules/<vertical>/`. No exceptions.

### Naming conventions

| Thing | Convention | Example |
|---|---|---|
| React component file | `PascalCase.tsx` | `ListingCard.tsx` |
| Hook file | `use-kebab.ts` | `use-hydrated.ts` |
| Utility / non-component | `kebab-case.ts` | `format-inr.ts` |
| Server fn module | `<action>.<entity>.functions.ts` | `list.deals.functions.ts` |
| Server-only helper | `*.server.ts` | `whatsapp.server.ts` |
| Route file | flat dot-separated, TanStack | `c.$category.$subcategory.tsx` |
| Zod schema | `<entity>.schema.ts`, exports `<Entity>Schema` + `type <Entity>` | `deal.schema.ts` |
| Test | co-located `*.test.ts` | `format-inr.test.ts` |
| CSS token | `--kebab-case` semantic name | `--color-surface-elevated` |

### Component architecture

- **One card, many variants** — `ListingCard` renders every vertical via a discriminated `variant` prop. No `DealCard`, `RestaurantCard`, `PropertyCard`.
- **Presentational vs container split:** presentational lives in `components/shared`; container (data + hooks) lives in `modules/<vertical>/components`.
- **No prop drilling >2 levels** — hoist to route context or a scoped provider.
- **Server data flows via TanStack Query only** — never `useEffect + fetch`, never `useState` for server data.

### Import rules

- `@/` alias for `src/*`. No `../../..`.
- Barrel `index.ts` files ONLY in `components/ui` (shadcn's convention) — nowhere else (kills tree-shaking + code-splitter effectiveness).
- Client-imported files must not import `*.server.ts` or anything from `integrations/supabase/client.server`.
- Server fn handlers read `process.env.*` inside `.handler()` only, never at module scope.
- Never import a browser-only lib (Leaflet/MapLibre, chart libs) statically in a route module — dynamic `import()` behind `<ClientOnly>`.
- Never import from `react-router-dom`. Always `@tanstack/react-router`.

### API naming (server functions)

- Verbs: `list`, `get`, `create`, `update`, `delete`, `action` (domain verbs like `claimDeal`, `bookService` fall under `action`).
- Every server fn has `.inputValidator(zod)` before `.handler()`. No exceptions.
- Protected fns use `.middleware([requireSupabaseAuth])`; role checks happen inside handler via `context.supabase` querying `has_role`/`has_business_access`.
- Public endpoints (webhooks, sitemaps) live under `src/routes/api/public/*` and MUST verify signatures / secrets inside the handler.

### Database naming (for future migrations)

- Tables: `snake_case`, plural (`businesses`, `wallet_transactions`).
- Columns: `snake_case`, singular; timestamps always `created_at`, `updated_at`, soft-delete `deleted_at`.
- Primary keys: `id uuid default gen_random_uuid()`.
- Foreign keys: `<referenced_singular>_id` (`business_id`, `city_id`).
- Booleans: `is_*` / `has_*`.
- Enums: `snake_case` type name + values (`app_role`: `consumer|vendor|city_admin|super_admin`).
- Every `public.*` table: `GRANT` block co-located, then `ENABLE RLS`, then policies (per platform rule).
- Every table: `(city_id, created_at DESC)` index by default; add `(city_id, category_id, status)` for listables.

---

## 3. Coding Standards

- **TypeScript strict** on. No `any` in committed code; use `unknown` + narrow. `// @ts-expect-error` requires a reason comment.
- **Zod on every boundary** — server fn input, form submit, external API response. Types derived from schemas, not hand-written.
- **Errors:** throw typed domain errors (`AuthError`, `NotFoundError`, `ValidationError`, `RateLimitError`); server fn wrapper maps to HTTP. Never leak stack traces to clients. Never `catch` and swallow — either handle or rethrow.
- **Redirects in `beforeLoad`:** rethrow `isRedirect(e)` before generic error handling.
- **Logging:** structured (`{ level, event, actor_id, resource_id, city_id, ... }`) via a `lib/log` helper on the server; client uses console only in dev.
- **No console.log in committed client code** (lint-enforced). Toasts for user-visible errors.
- **Pure functions in `lib/`** — no side effects at import time (Cloudflare Workers disallow module-scope `crypto.randomUUID`, `Math.random`, I/O).
- **SOLID applied pragmatically:** single-responsibility per module folder; open/closed via variant props not forks; dependency inversion for `search/`, `notifications/`, `payments/`, `ai/` (interface + adapter).
- **KISS/DRY balance:** duplicate twice, extract on the third occurrence. Premature abstraction is worse than duplication.

---

## 4. Performance Standards

- **Bundle budget** (initial JS, gz): Home ≤ 180 KB, any leaf route ≤ 220 KB. CI check fails the build otherwise.
- **Images:** hero ≤ 60 KB AVIF, card ≤ 15 KB. Always `aspect-*` wrapper. Bundled assets via `vite-imagetools`; user uploads through image transformer with allow-listed hosts.
- **LCP preload** in leaf route `head().links` for the hero image only.
- **Lazy load:** any component >30 KB gz (maps, charts, editors, video) via `React.lazy` behind `<ClientOnly>` where applicable.
- **Code splitting:** automatic per route; do not import heavy modules across route boundaries.
- **Caching:**
  - Anonymous SSR (`/`, `/c/*`, `/n/*`, `/b/*`, `/deals*`, `/restaurants*`, `/blog*`): edge cache 60s SWR 300s.
  - Query cache keys: `[city, entity, id?, filters?]`. Mutations invalidate via `predicate` on `(city, entity)`, never `invalidateQueries()` bare.
  - Storage assets: `public, max-age=31536000, immutable` with content-hashed URLs.
- **Query optimization:** every list query paginated (max 24), every filter maps to an indexed column, `explain analyze` required for any new list endpoint hitting a table >100k rows.
- **Core Web Vitals targets** (p75, mobile India, 4G): LCP ≤ 2.0s, INP ≤ 200ms, CLS ≤ 0.05, TTFB ≤ 300ms edge / 600ms origin.

---

## 5. Security Standards

- **Auth:** email + Google + phone OTP. HIBP leaked-password check on signup. Turnstile on OTP + review + classifieds post + signup.
- **Session:** Supabase-managed via generated middleware; no hand-rolled JWT handling.
- **Authorization = server-side only.** Client role reads are for UI hints; every mutation re-checks via `has_role(auth.uid(), 'x')` and `has_business_access(auth.uid(), business_id)` (SECURITY DEFINER). Never use `supabaseAdmin` to *determine* the caller's role.
- **RLS:** every public table has RLS enabled and explicit policies per role. `user_roles` is separate from `profiles`. GRANT block co-located with CREATE TABLE.
- **Input validation:** Zod on server fn input; client-side mirrors for UX only.
- **File upload rules (MVP):** MIME sniff + max size (image 5 MB, doc 10 MB) + max dimensions (4096×4096) + EXIF strip + per-user path prefix + signed short-TTL URLs. Virus scan hook Phase 3.
- **Rate limits** (via `rate_limits` table keyed by `user_id + action` or `ip + action`):

| Action | Limit |
|---|---|
| OTP send | 5 / hour / phone, 20 / day / IP |
| Review create | 3 / day / user |
| Deal claim | 10 / day / user |
| Message send | 30 / hour / user |
| Classifieds post | 5 / day / user |
| Search | 60 / minute / IP |

- **Audit log:** all admin/vendor writes + role changes append to `audit_log` with actor, action, before/after JSON.
- **Secrets:** never in `import.meta.env`, never in client bundle. `LOVABLE_API_KEY` server-side only.
- **CSP + Referrer-Policy + Permissions-Policy** set at root; frame-ancestors `'none'` outside embedded views.
- **PII:** KYC data in a private schema, never selectable by RLS; masked in admin UI by default.

---

## 6. UI Standards

- **Design system:** all color / gradient / shadow / radius / spacing are semantic tokens in `src/styles.css`. Zero hardcoded `text-white`, `bg-black`, `bg-[#...]`, `text-gray-*` in components (lint-enforced).
- **Breakpoints (Tailwind defaults):** `sm 640` `md 768` `lg 1024` `xl 1280`. Design at 390 px first.
- **Typography scale:** `display / h1 / h2 / h3 / body-lg / body / caption / mono`. No arbitrary `text-[19px]`.
- **Icons:** `lucide-react` only. `size-4` default, `size-5` in headers. Icon-only buttons require `aria-label`.
- **Animation:** framer-motion for orchestrated sequences; Tailwind transitions for hover/press. Respect `prefers-reduced-motion`. Default duration 150–200 ms; easing `cubic-bezier(0.2, 0, 0, 1)`.
- **Component reuse rule:** if you're about to create `FooCard`, first check whether `ListingCard` + variant covers it. Duplicate cards are review-blockers.
- **Tap targets ≥ 44×44** on mobile. Primary CTA lives in the thumb zone (bottom 25%).
- **Empty states are prescriptive** — title + one-sentence explanation + primary next action.
- **Trust cluster** (verified badge + rating + review count + activity signal) is a single component reused everywhere.

---

## 7. SEO & AI Search Standards

- **URLs:** lowercase, hyphenated, meaningful, stable. Never rename a slug without a `slug_history` redirect row.
- **Route metadata:** every shareable route defines its own `head()` with unique `title`, `description`, `og:title`, `og:description`. `og:image` ONLY on leaf routes (never `__root`). Twitter card set. Canonical is relative.
- **Schema.org (JSON-LD, one per applicable entity):** `LocalBusiness` on `/b/:slug`, `Offer` on deals, `Restaurant`, `Event`, `JobPosting`, `Product`, `Article`, `BreadcrumbList`, `FAQPage` + `speakable`. Split JSON-LD scripts stream last, not blocking LCP.
- **Answer block rule:** every commercial detail/list route MUST render an `<AnswerBlock>` (plain-English summary paragraph, 40–90 words) above the fold. Enforced by ESLint custom rule.
- **Internal linking contract:**
  - Every business page → its category + neighborhood pages.
  - Every category page → sibling neighborhoods and top merchants.
  - Every neighborhood page → categories represented in it.
- **Sitemaps:** chunked per vertical (`/sitemap.xml` index + `/sitemap-<vertical>.xml`), generated at request time from Postgres, cached 15 min.
- **`robots.txt` + `llms.txt` + `llms-full.txt`** shipped from Day 1. `llms-full.txt` regenerated nightly.
- **Programmatic SEO matrix approved:** `/c/:cat/in/:hood`, `/best/:cat/in/:hood`, `/near/:landmark`, `/:cat/under-:price`, `/:cat/open-now`.
- **Entity hubs:** neighborhoods hub, landmarks hub, cuisines hub (linked from footer + city header).
- **E-E-A-T on blog:** real named authors with `sameAs`, `dateModified` current, in-content citations.

---

## 8. Git & Development Workflow

- **Branch model:** trunk-based. `main` is always releasable. Feature branches: `feat/<scope>-<short-desc>`; fixes: `fix/<scope>-...`; short-lived (<3 days).
- **Commits:** Conventional Commits — `feat(deals): add claim flow`, `fix(auth): rethrow isRedirect`, `chore`, `refactor`, `perf`, `docs`, `test`, `build`. Squash-merge to `main`.
- **PR rules:**
  - Max 400 LOC diff (excluding generated). Larger = split.
  - PR description template: *What / Why / Screenshots / Checklist (§9).*
  - CI must pass: typecheck, lint, unit tests, bundle-size, a11y (axe on Storybook snapshots later).
  - One approver minimum; two for schema migrations or auth changes.
- **ADRs (Architecture Decision Records):** `docs/adr/NNNN-title.md` for any deviation from this rulebook or introduction of a new dependency. Numbered, dated, one page.
- **Migrations:** every schema change is a forward-only migration file, reviewed with GRANT + RLS in the same file. No manual DB edits in prod.
- **Release strategy:** continuous deploy from `main` (preview auto-deployed; production on merge). Feature flags (`feature_flags` table, scoped by city + role) for anything not ready for 100% traffic.
- **Rollback:** database migrations require a rollback plan section in the PR. Feature flags kill risky UI in seconds.

---

## 9. Quality Standards

- **Testing pyramid:**
  - **Unit** (Vitest): all `lib/*` and Zod schemas. Coverage floor 80% for `lib/`.
  - **Integration**: every server fn — happy path + auth-denied + validation-error. Runs against a Cloud test project.
  - **E2E (Playwright)**: critical flows only — signup, claim deal, vendor post deal, admin approve. Runs on PR against preview URL.
  - **No snapshot tests of large trees** (brittle, low signal).
- **Accessibility:** WCAG 2.2 AA. Axe check on every PR-changed route. Keyboard-only traversal for every transactional flow.
- **Lighthouse targets (mobile, throttled):** Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO 100.
- **Performance benchmarks** enforced in CI: bundle budget (§4), image budget, LCP synthetic run.
- **Documentation:** every module has a `README.md` — purpose, public exports, gotchas, ADR links.

---

## Architectural Risks (call out before code)

1. **WhatsApp API vendor lock-in** — pick MSG91 or Gupshup via an adapter interface in `modules/notifications/` from Day 1; both cost/reliability need re-evaluation at 100k msgs/month.
2. **Postgres FTS ceiling** — plan the Meilisearch/Typesense swap trigger explicitly (p95 search > 200 ms sustained, or >500k active listings). Interface abstraction is mandatory now, migration later.
3. **Realtime scale** — Supabase Realtime is fine for chat + order status up to ~10k concurrent; needs sharding review before Phase 4 (q-commerce order tracking).
4. **Cloudflare Worker constraints** — no `child_process`, `sharp`, native binaries. All image ops go through the transformer service, not in-worker.
5. **Multi-city sharding** — every query must include `city_id`. A single-tenant leak now becomes a partitioning nightmare at 3+ cities. Enforce via lint check on server fn queries.
6. **AI cost drift** — cap Lovable AI Gateway spend per feature via server-side quota table (`ai_usage` per user/day). No unbounded LLM loops.
7. **Vendor RLS surface** — `has_business_access()` must be audited every time a new vertical adds a writable table. Include in PR review checklist.
8. **SEO regressions on slug rename** — `slug_history` + 301 middleware must land with the first user-editable slug field, not after.

---

## Engineering Checklist (every PR must pass)

**Architecture**
- [ ] No new dependency without ADR
- [ ] Placed in correct folder per §2; no `src/pages/`, no `react-router-dom`
- [ ] Reused `ListingCard` / `MerchantCard` / `TrustCluster` / `FilterSheet` / `AnswerBlock` where applicable — no duplicate card/filter components
- [ ] Server fn follows `<action>.<entity>.functions.ts` naming, with `.inputValidator(zod)` before `.handler()`
- [ ] `process.env.*` read inside `.handler()`, never at module scope
- [ ] No `*.server.ts` imported from a client-reachable file

**Data & security**
- [ ] Every new `public.*` table: GRANT + RLS + policies in the same migration
- [ ] Every mutation: role check via `has_role` / `has_business_access` inside the handler
- [ ] Every user input: Zod-validated server-side
- [ ] Rate limit applied if action is spammable
- [ ] File upload: MIME + size + dimension + EXIF strip
- [ ] `audit_log` write on admin/vendor mutations
- [ ] No secrets in client bundle; no `VITE_` prefix on server secrets

**Performance**
- [ ] Bundle delta ≤ +10 KB gz for the changed route (justify otherwise)
- [ ] Images sized to budget (hero 60 KB, card 15 KB) with `aspect-*` wrapper
- [ ] Heavy libs dynamic-imported behind `<ClientOnly>` where relevant
- [ ] TanStack Query keys are `[city, entity, id?, filters?]`; mutations invalidate by `predicate`
- [ ] LCP preload set on the leaf route if it owns the hero

**UI & a11y**
- [ ] Only semantic tokens — no `text-white` / `bg-[#...]` / `text-gray-*`
- [ ] Icon-only buttons have `aria-label`
- [ ] Tap targets ≥ 44×44 on mobile
- [ ] Keyboard flow tested; axe passes on the changed route
- [ ] `prefers-reduced-motion` respected

**SEO / AI**
- [ ] Shareable route has unique `head()` (title, desc, og:*, twitter:*, canonical)
- [ ] `og:image` on leaf only, never on `__root`
- [ ] JSON-LD present for applicable entity (LocalBusiness / Offer / FAQPage / Breadcrumb / etc.)
- [ ] `<AnswerBlock>` present on commercial detail/list routes
- [ ] Internal links to category + neighborhood siblings from every merchant page
- [ ] Slug change wired through `slug_history` + 301

**Multi-city**
- [ ] Every new query and RLS policy scoped by `city_id`
- [ ] Composite indexes `(city_id, created_at DESC)` + `(city_id, category_id, status)` present on listable tables

**Quality**
- [ ] Unit tests for new `lib/` and schemas (≥80% for `lib/`)
- [ ] Integration test for new server fn (happy + auth-denied + validation-error)
- [ ] E2E updated if a critical flow changed
- [ ] `README.md` updated in the touched module
- [ ] Feature-flagged if not GA
- [ ] Rollback plan in PR description for schema/auth changes

If any box is unchecked without a written justification in the PR, the PR is blocked. No exceptions during Phase 1.


---

# Raipur Deal — Design System & UX Blueprint v1

_Reference doc. No code. Every future module must conform._

---

## 1. Brand Design Language

**Personality:** Local, warm, credible, fast. "Editorial hyperlocal." Feels like a curated city guide, not a coupon dump.
**Voice:** Direct, plain-Hindi-friendly, never salesy. Numbers over adjectives ("Save ₹240", not "Huge discount!").
**Visual identity:**
- Off-white paper canvas + deep ink type = editorial weight.
- Single saturated brand accent (Ember Orange) reserved for CTAs & savings — never decorative.
- Photography-forward: real Raipur streets, real thalis, real shopfronts. No stock, no gradients as hero.
- Rounded 12–16px radii; hairline 1px borders; soft, low-spread shadows.
**Trust signals (must appear on every commercial surface):** Verified badge, "Visited by N locals this week", real review count + date, distance from user, "Claim/Report" link, business phone visible without login.
**Premium feel drivers:** generous whitespace, Playfair display headings + Inter body, restrained color, 60fps interactions, zero layout shift, offline-tolerant images.
**Emotional arc:** Land → recognize a neighborhood → trust a face/photo → tap once → save money in <10s.

---

## 2. Color System (semantic tokens)

All tokens live in `src/styles.css` as OKLCH. Never hardcode hex in components.

| Token | Light | Use |
|---|---|---|
| `--background` | Warm paper #FAF7F2 | Page canvas |
| `--surface` | Pure white | Cards, sheets, inputs |
| `--surface-muted` | #F2EEE7 | Section bands, skeletons |
| `--foreground` | Ink #14110F | Primary text, headings |
| `--muted-foreground` | #6B6560 | Secondary text, meta |
| `--border` | #E8E2D8 | Hairlines, dividers, input borders |
| `--primary` (Ember) | oklch(0.66 0.19 40) | CTAs, price savings, active nav |
| `--primary-foreground` | White | Text on primary |
| `--secondary` (Deep Teal) | oklch(0.42 0.09 200) | Links, category chips selected, info |
| `--success` | oklch(0.62 0.15 155) | Verified, "In stock", confirmations |
| `--warning` | oklch(0.78 0.16 75) | "Closing soon", limited stock |
| `--destructive` | oklch(0.58 0.22 25) | Errors, expired, delete |
| `--rating` | oklch(0.78 0.16 85) | Star fills only |
| `--overlay` | rgba(20,17,15,.55) | Sheets, dialogs backdrop |

Rules: Primary Ember appears max once per viewport as CTA. Success/Warning/Error never used decoratively. Dark mode inverts background/foreground; accents desaturate ~10%.

---

## 3. Typography

- **Display:** Playfair Display (600/700) — headings, hero, section titles.
- **UI/Body:** Inter (400/500/600) — everything else.
- **Numeric:** Inter tabular-nums for prices, ratings, distance.

**Mobile scale (base 16):** 12 caption / 14 body-sm / 16 body / 18 lead / 22 h4 / 26 h3 / 32 h2 / 40 h1.
**Desktop scale:** 12 / 14 / 16 / 18 / 22 / 28 / 40 / 56.
Line height 1.5 body, 1.15 display. Max line length 68ch. Never all-caps except 11px eyebrow labels with 0.08em tracking.

---

## 4. Spacing (4px grid)

Scale: 4, 8, 12, 16, 20, 24, 32, 40, 56, 72, 96.
- Card inner padding: 16 mobile / 20 desktop.
- Rail gap: 12 mobile / 16 desktop.
- Section vertical rhythm: 40 mobile / 72 desktop.
- Page gutter: 16 mobile / 24 tablet / 32 desktop, max content width 1200px.
- Tap targets ≥ 44×44. Sticky bottom CTA reserves 88px safe area.

---

## 5. Component Library (single source of truth)

Every card variant below is ONE `ListingCard` primitive with a `kind` prop — no duplicates.

- **Button:** primary (Ember fill), secondary (ink outline), ghost, destructive, icon. Sizes sm/md/lg. Loading = spinner replaces label, width locked.
- **ListingCard** kinds: `deal | business | restaurant | service | property | job | product | event`. Layouts: `rail` (240px), `grid`, `list`. Always shows: image (4:3), title, 1-line meta, price/offer, rating, distance, verified badge, save-heart.
- **OfferCard:** strike price, new price in Ember, savings pill, expiry countdown ("Ends in 2d"), redeem CTA.
- **Badge:** verified (teal check), featured (ink), new, limited, closed. Pill shape, 11px.
- **Rating:** star + numeric + count `(4.6 · 218)`. Tap opens reviews.
- **Price block:** ₹ tabular, "Was ₹X" strikethrough, "Save ₹Y (Z%)".
- **Search:** single global box, inline scope switcher (All / Deals / Food / Services / Jobs), voice mic, recent + trending suggestions, Hindi transliteration hint.
- **Input / Select / Checkbox / Radio / Switch:** 44px height, floating label optional, inline error under field, success tick on blur.
- **Tabs:** underline on desktop, segmented pill on mobile, swipeable.
- **Nav (desktop):** sticky slim header — logo, city switcher, mega-search, category mega-menu, Sell/List CTA, saved, profile.
- **Bottom Nav (mobile):** Home · Explore · Search (center FAB) · Saved · Account. 5 items max, active in Ember.
- **Sidebar:** dashboards only.
- **Filters:** bottom sheet on mobile, left rail on desktop. Applied filters as removable chips above results. "Apply (N results)" sticky CTA in sheet.
- **Dialogs:** centered ≤480px, dismiss on backdrop + esc + swipe-down mobile.
- **Toast:** bottom-center mobile, bottom-right desktop, 4s, single-line, one action.
- **Loading:** skeletons match final layout exactly (no spinners for page loads). Spinner only for <button> actions.
- **Empty state:** illustration + one-line reason + one primary action + one secondary link.
- **Error state:** ink icon, retry button, "Report issue" text link, error id.
- **Pagination:** infinite scroll on mobile with "Load more" fallback; numbered on desktop for SEO pages.
- **Breadcrumb:** desktop only, drives BreadcrumbList schema.
- **FAQ:** accordion, one open at a time, drives FAQPage schema.
- **Trust section:** verified count, reviews count, years serving Raipur, press logos.
- **Reviews:** photo, name, date, star, verified-purchase badge, "Helpful" counter, owner reply thread.
- **Map preview:** static tile with pin; tap → full map sheet with directions CTA.
- **Gallery:** 1-up hero + 2×2 thumbs on desktop, swipeable pager on mobile.
- **Media viewer:** pinch-zoom, swipe-down dismiss, counter, share.
- **Share sheet:** native OS share on mobile; WhatsApp + Copy + X on desktop.

---

## 6. Homepage Sections (mobile-first order)

1. **Header:** city switcher (Raipur ▾), search, saved.
2. **Hero:** editorial headline of the day + 1 curated deal ("Today in Raipur"). _Why: sets editorial trust, not a carousel._
3. **Search:** sticky on scroll. _Why: primary conversion._
4. **Category chips:** horizontal scroll — Food, Salon, Gyms, Doctors, Repair, Property, Jobs, Events, Buy/Sell. _Why: fastest scoped intent._
5. **Today's Deals rail.** _Why: urgency + reason to return daily._
6. **Trending Nearby rail** (uses geo). _Why: relevance beats popularity._
7. **By Neighborhood grid** (Shankar Nagar, Pandri, Telibandha…). _Why: local mental model._
8. **Featured Businesses** (paid + editorial). _Why: monetization + variety._
9. **Restaurants** rail with cuisine chips.
10. **Services** grid (top 8 use-cases).
11. **Property** teaser (rent + buy tabs).
12. **Jobs** teaser (top 5 nearby).
13. **Buy & Sell** rail (thumbnails).
14. **Events this week** rail.
15. **From the Blog** — "Best of Raipur" editorial (SEO + AI-search fuel).
16. **Trust strip:** verified count, reviews, WhatsApp support.
17. **Footer:** city links, category links, about, legal, app links, language switcher.

Each section: eyebrow label, H2, right-side "See all" link, horizontal rail on mobile / grid on desktop.

---

## 7. Navigation UX

- **Desktop:** slim sticky top bar, mega-menu on category hover (grouped by vertical + top neighborhoods + editorial links).
- **Tablet:** same top bar, mega-menu becomes drawer.
- **Mobile:** top bar collapses to logo + search icon + saved; primary nav is bottom.
- **Bottom nav:** Home / Explore / [+ Search FAB] / Saved / Account. Center FAB opens full-screen search.
- **Quick actions (long-press FAB):** Call last-viewed business, WhatsApp support, Scan QR at store.
- **Back:** always visible top-left on detail pages, uses history not hard-home.

---

## 8. Listing Pages (shared skeleton, vertical-specific facets)

Common: sticky search + filter bar, applied-filter chips, sort dropdown, result count + map toggle, grid of ListingCards, infinite scroll, SEO H1 + intro paragraph + FAQ block at bottom.

Vertical facets:
- Business: category, neighborhood, open-now, rating, verified.
- Restaurant: cuisine, veg/non-veg/jain, price ₹–₹₹₹₹, dine-in/delivery, open-now.
- Service: sub-service, at-home/at-shop, price range, availability today.
- Property: buy/rent, BHK, budget, furnishing, locality, amenities.
- Rental: category, deposit, duration.
- Buy & Sell: category, price, condition, posted-within.
- Jobs: role, experience, salary, full/part-time, locality.
- Events: date, category, free/paid.
- Products: category, brand, price, rating, in-stock.

Map toggle: split view desktop, full-screen sheet mobile with card carousel synced to pins.

---

## 9. Detail Pages (shared anatomy)

Order: gallery → title + verified + rating + distance → primary CTA (Call / WhatsApp / Claim / Apply / Book) sticky on mobile → key facts strip → offer/price block → description → **AnswerBlock** (structured Q&A for AI search) → amenities/menu/specs → map + directions → hours → reviews → owner reply → related items rail → FAQ → report/claim.

Vertical specifics:
- Business/Restaurant: menu tab, photos tab, timings, popular items.
- Service: pricing table, "Book slot" calendar.
- Offer: countdown, redemption steps, T&Cs, "Show at store" QR.
- Product: variants, delivery ETA, return policy.
- Property: floor plan, EMI calc, owner/agent tag, site-visit CTA.
- Rental: available dates picker, deposit breakdown.
- Job: apply-with-profile, JD, company card, similar jobs.
- Event: date, venue map, ticket tiers, add-to-calendar.

Primary CTA rule: exactly one Ember button per detail page.

---

## 10. Dashboards

**Customer:** Saved, Claimed offers (with QR), Bookings, Reviews I wrote, Addresses, Notifications, Language, Logout. Card-based, one column mobile.
**Vendor:** Today snapshot (views, calls, WhatsApp clicks, claims), Listings, Offers, Photos, Reviews & replies, Leads inbox, Billing, Team, Insights (search terms → me). Sidebar desktop, bottom-tab mobile.
**Admin:** Moderation queue, Claims verification, Vendor KYC, Content (blog/editorial), Cities, Categories, Feature flags, Rate-limits, Audit log, Revenue.

---

## 11. Micro-interactions

- Hover: elevation +1 shadow, 120ms.
- Press: scale 0.98, 80ms.
- Save-heart: fill + soft haptic + confetti-free bounce.
- Success: inline tick, no modal.
- Error: shake 2×, 6px.
- Toast enter: slide-up 200ms ease-out.
- Skeleton shimmer: 1.4s linear, disabled if `prefers-reduced-motion`.
- Swipe-down: dismisses sheets, viewer, dialogs.
- Pull-to-refresh on home & listings.

---

## 12. Mobile UX

- All primary actions in bottom thumb zone (lower 40% of screen).
- Sticky CTA on every detail page.
- Sticky search on home after 200px scroll.
- Bottom sheets for filters, sort, share, city switch.
- Single-hand: no top-right destructive actions.
- WhatsApp CTA opens `wa.me` with prefilled localized message.
- Tel: CTA logs event before dial for analytics.

---

## 13. Accessibility

- WCAG 2.2 AA minimum. Contrast ≥ 4.5:1 body, 3:1 large.
- Focus ring: 2px Ember outline + 2px offset, always visible on keyboard.
- All icon buttons `aria-label`ed.
- Screen-reader landmarks: one `<main>`, nav/aside/footer semantic.
- Forms: label + error + description linked via `aria-describedby`.
- Motion: honor `prefers-reduced-motion`.
- Touch target ≥ 44×44. Hindi/English lang attribute switches per string.

---

## 14. Performance-friendly Design

- Two fonts max, subset Latin + Devanagari, `font-display: swap`.
- Image `aspect-ratio` reserved → zero CLS.
- Skeletons mirror final DOM.
- Rails use CSS scroll-snap, not JS carousels.
- Animations GPU-only (transform/opacity).
- No parallax, no autoplay video on home.
- Route budget: Home ≤180KB JS, Listing ≤160KB, Detail ≤140KB.

---

## 15. UX Improvements (click-reduction wins)

- Phone/WhatsApp visible **without login** — biggest conversion lift.
- One-tap "Claim offer" → generates QR; no form.
- "Call & Save" combo button on business cards (long-press = save).
- Persistent city + neighborhood so filters pre-apply next visit.
- Search understands "salon near me under 500" (NL parser → filters).
- Recently viewed rail on home for returning users.
- WhatsApp login as primary, OTP fallback — removes password + email friction.
- Vendor "reply to review" via WhatsApp deep-link, no dashboard login needed.
- Auto-fill address from map pin; never ask pincode manually.
- Show live "N people viewing" only when true — trust > vanity.

---

## Screen Inventory (Phase 1)

Home · Explore · Search results · Category listing (×9 verticals) · Neighborhood listing · Detail (×9 verticals) · Offer detail · Reviews list · Write review · Save list · Claimed offers · Auth (WhatsApp/OTP) · Profile · Settings · Language · City switcher · Vendor onboarding (5 steps) · Vendor dashboard (8 screens) · Admin (10 screens) · Blog index · Blog article · Best-of programmatic page · About · Contact · Legal (3) · 404 · 500 · Offline.

## Component Inventory

Button, IconButton, Link, Badge, Chip, Tag, Avatar, Rating, PriceBlock, OfferPill, CountdownTimer, Input, Textarea, Select, Combobox, Checkbox, Radio, Switch, Slider, DatePicker, TimePicker, FileUpload, PhoneInput, OTPInput, SearchBar, FilterSheet, SortMenu, Tabs, SegmentedControl, Accordion, Breadcrumb, Pagination, Card, ListingCard, OfferCard, ReviewCard, VendorCard, Gallery, MediaViewer, MapPreview, MapFull, ShareSheet, Dialog, Sheet, Drawer, Toast, Alert, Banner, Skeleton, Spinner, EmptyState, ErrorState, FAQ, AnswerBlock, TrustStrip, Footer, TopNav, BottomNav, Sidebar, MegaMenu, CityPicker, LanguageSwitcher, StickyCTA, FAB.

## UX Checklist (per screen)

- [ ] Primary action reachable in thumb zone
- [ ] ≤ 3 taps from home to conversion
- [ ] Skeleton matches final layout
- [ ] Empty + error + offline states designed
- [ ] All CTAs have loading state
- [ ] Sticky CTA on detail pages
- [ ] No layout shift on image load
- [ ] Works one-handed on 360px width
- [ ] Phone/WhatsApp visible pre-login
- [ ] Analytics event on every CTA

## Design Consistency Checklist

- [ ] Uses semantic tokens only, no hex/hardcoded colors
- [ ] Uses ListingCard primitive, no bespoke card
- [ ] Ember used exactly once per viewport
- [ ] Spacing on 4px grid
- [ ] Type from defined scale only
- [ ] Radius 12 or 16, shadows from token set
- [ ] Icons from single set (Lucide), 20/24px
- [ ] Copy tone: direct, local, no exclamation marks
- [ ] Hindi + English strings both defined

## Future Design Guidelines

- New vertical = new facet config + card kind, not new card component.
- New city = data change only; no design change.
- Never add carousels with auto-advance.
- Never add modal on landing.
- Every new commercial page ships with AnswerBlock + FAQ + Breadcrumb schema.
- Dark mode ships when 30% of DAU opt in — not before.
- Motion budget: max 1 hero motion per screen.
- Any new component must land in Storybook + tokens doc before use.


---

# Module Implementation Plan (Lightweight)

Guiding rule: **one primitive per concept, per-module facets on top.** Every module below reuses `ListingCard`, `FilterSheet`, detail-page skeleton, review system, save/share, WhatsApp/Call CTAs, and the shared merchant graph. Only the *facets* (JSONB `business_attributes`) and *transactional* pieces differ.

## Shared Foundation (built once, used by all)

- **Entities:** `city`, `neighborhood`, `merchant`, `listing`, `media`, `review`, `save`, `claim`, `report`, `category`, `attribute_schema`, `lead_event`, `user`, `user_role`.
- **Search:** single Postgres FTS index across `listing` + `blog` scoped by `city_id` and `module`. Trigram for typos. Vector embedding column reserved for phase 2 semantic search.
- **Location:** every listing has `neighborhood_id` + `geog(point)`; distance is computed server-side, cached per session.
- **Comms rail:** WhatsApp deep-link + Call + In-app inbox. Chat is one table (`thread`, `message`) shared by Buy&Sell, Services, Property, Rentals, Jobs — never per-module.
- **Payments:** deferred to Phase 2 (Marketplace + QCommerce + Restaurants). Everything else is lead-gen only in MVP.
- **Multi-city:** every query filters by `city_id` from URL slug (`/raipur/...`). Adding Bhilai = data insert, no code.

## Module Matrix (MVP scope, essentials only)

| Module | Core object | Txn in MVP? | Unique surfaces | Reuses |
|---|---|---|---|---|
| Shops (directory) | merchant + shop_category | No — lead-gen | Category chips (10 shop cats), storefront page | ListingCard, detail skeleton |
| Marketplace | product + order | Phase 2 | Cart, Checkout, Orders, Wishlist | product = listing kind, reviews |
| Quick Commerce | sku + slot | Phase 2 | Cart with delivery slot, dark-store inventory | Marketplace cart, orders |
| Services | service_listing + booking_request | Lead-gen MVP, booking Phase 2 | Sub-service picker, at-home toggle, slot picker | detail skeleton, chat |
| Property | property_listing | Lead-gen only | BHK/budget filters, floor plan, EMI calc | detail, chat, map |
| Rentals | rental_listing + availability | Request-to-book MVP | Date picker, deposit block | detail, chat |
| Buy & Sell | classified_listing | Never (P2P) | Negotiate chat, Featured boost, expiry | chat, ListingCard |
| Restaurants | merchant + menu + table_slot | Table booking MVP, delivery Phase 2 | Menu tab, cuisine facets, dine-in booking | detail, reviews |
| Jobs | job_listing + application | Apply MVP | JD, apply-with-profile, employer card | detail, chat |
| Events | event_listing + ticket | Free RSVP MVP, paid Phase 2 | Date, venue, tiers, calendar | detail, share |
| Offers | offer (belongs to merchant) | Claim → QR MVP | Countdown, redemption QR, T&Cs | OfferCard, detail |
| Blog | article | n/a | Editorial + programmatic "Best of" | AnswerBlock, FAQ |

## Module → Module Relationships

```text
merchant ──┬── shop (Shops)
           ├── restaurant (Restaurants)
           ├── service_listing (Services)
           ├── product (Marketplace / QCommerce)
           ├── property_listing (Property)
           ├── rental_listing (Rentals)
           ├── job_listing (Jobs)
           ├── event_listing (Events)
           └── offer (Offers) ── links to any of the above
user ── save / review / claim / lead_event / order / application ── any listing
blog.article ── links[] → any listing (drives internal linking + AI search)
```

One merchant can own listings across many modules. Vendor dashboard groups everything under that merchant, not per module.

## Per-Module Notes

### Shops (Directory)
Flow: Home → Shop category → Neighborhood filter → Shop detail → Call/WhatsApp/Directions.
Essentials: 10 seed categories, verified badge, hours, photos, offers rail on storefront.
Skip: inventory, e-comm — that's Marketplace.

### Marketplace (Amazon-style) — Phase 2
Flow: Category → PLP → PDP → Cart → Checkout (address, COD/UPI) → Order tracking.
Essentials: product variants, wishlist (reuses `save`), reviews (reuses `review`), single-vendor orders (no split-shipment in MVP).
Skip: multi-warehouse, subscriptions, seller ratings v2.

### Quick Commerce (Blinkit-style) — Phase 2
Flow: Address gate → Category grid → Add to cart → Slot pick → Pay → Live status.
Essentials: dark-store SKU inventory (per store, per pincode), 30–60 min slots, cart minimum, out-of-stock swap.
Reuses Marketplace cart + orders; adds `store` + `inventory` tables.
Skip: 10-min promise, rider app v1 — use manual dispatch board.

### Services (Urban Company-style)
MVP flow: Sub-service → Provider list (rating, distance, price-from) → Detail → **Request quote via WhatsApp** OR Book slot.
Essentials: sub-service tree, at-home toggle, price-from, availability today badge, review + verified.
Phase 2: in-app booking + payment + provider app.

### Property
Flow: Buy/Rent tab → City → Locality + BHK + Budget → PLP → Detail → Contact owner/agent (WhatsApp).
Essentials: owner vs agent tag, floor plan image, EMI calc, similar properties.
Skip: virtual tours, home-loan integrations in MVP.

### Rentals
Flow: Category → Date range → PLP → Detail → Request-to-book (WhatsApp confirm).
Essentials: availability calendar, deposit breakdown, pickup/delivery flag.
Skip: instant book, insurance — Phase 2.

### Buy & Sell (OLX-style)
Flow: Category → PLP → Detail → **Chat / Call / WhatsApp** with negotiable price.
Essentials: post-in-60s flow (photo → category → price → locality → publish), 30-day expiry, Featured boost (paid), report/block.
Guardrails: rate-limit posts, phone-verified sellers only, image moderation.

### Restaurants
MVP: menu (image + PDF), photos, reviews, **table booking request** (date/time/party → WhatsApp confirm), offers.
Phase 2: online ordering (reuses Marketplace cart), live queue.

### Jobs
Flow: Role/locality → PLP → JD → Apply (attach profile or resume URL) → Employer inbox.
Essentials: role taxonomy, experience/salary filters, employer verification, similar jobs.
Skip: assessments, ATS.

### Events
Flow: This week → Detail → RSVP (free) or "Get tickets" (external link MVP) → Add to calendar.
Essentials: date/venue/tiers, organiser card, share.
Phase 2: paid ticketing + QR check-in.

### Offers
Attach to any merchant/listing. Types: flat, %, BOGO, coupon-code.
Flow: Offer detail → Claim → QR + code → Show at store → Merchant marks redeemed (WhatsApp link).
Essentials: expiry countdown, per-user claim cap, redemption log.

### Blog
Two article kinds: **editorial** (hand-written) and **programmatic** ("Best X in Y neighborhood" auto-assembled from listings + reviews, human-approved before publish).
Every article ends with FAQ + AnswerBlock + internal links → listings. Feeds `llms-full.txt`.

## User Flows (essentials only)

- **Discover → Convert (all modules):** Home → Category → Listing detail → Call/WhatsApp/Save. ≤ 3 taps.
- **Vendor onboarding:** Phone OTP → Business name + category + locality + photos → Publish (auto-unverified) → KYC later.
- **Claim your business:** Detail page → Claim → OTP to listed phone OR document upload → Admin verify → Dashboard access.
- **Review:** Only after `lead_event` (call/WA click/claim/order). Prevents fake reviews.
- **Search:** Single box, scope chip, NL parser ("plumber near me under 500") → filters.

## Scalability Notes

- Every module ships as `src/modules/<name>/` with its own routes, server functions, and Zod schemas. Cross-module code lives only in `src/modules/_shared/`.
- Facets stored as `business_attributes JSONB` with per-category Zod schema — new sub-vertical = new schema, no migration.
- Search, chat, reviews, save, offers, media, leads are **shared services** — never re-implemented per module.
- City is always a URL param + query filter — never a subdomain, never a build.
- Feature flags gate Phase 2 modules (Marketplace, QCommerce, Restaurant ordering, Paid events) so they can ship dark.

## Phase Sequencing

1. **P0 (foundation):** shared entities, auth, search, ListingCard, detail skeleton, reviews, save, offers, WhatsApp/Call, blog.
2. **P1 (lead-gen modules):** Shops, Services, Property, Rentals, Restaurants (info+table), Jobs, Events (free), Buy&Sell.
3. **P2 (transactional):** Marketplace, Quick Commerce, Restaurant ordering, Paid events, Services in-app booking.
4. **P3:** Multi-city expansion, semantic search, vendor app.

## Anti-scope (explicitly out of MVP)

Multi-warehouse logistics, rider app, in-app video calls, AI chatbots per vendor, loyalty points, wallet, subscriptions, virtual tours, home-loan brokerage, ATS, ticket scanning hardware.


---

# Auth, Roles & Permissions Architecture (Lightweight)

Guiding rule: **one identity, many roles.** A single `auth.users` row can hold Customer + Vendor + Staff roles simultaneously. Roles live in `user_roles` (never on profile). RLS enforces everything.

## Authentication Methods (MVP)

| Method | Primary use | Provider | Notes |
|---|---|---|---|
| **Mobile OTP (phone)** | Default for customers & vendors | Supabase Phone Auth (MSG91 SMS gateway India) | Primary rail — Tier-2 users have phone, not email |
| **Google** | Fast desktop sign-in | Lovable-brokered Google OAuth | One tap; auto-links to phone if same number verified later |
| **Email + Password** | Admins & power vendors | Supabase Email | HIBP leaked-password check ON; email verification required |
| **Forgot Password** | Email accounts only | `resetPasswordForEmail` → `/reset-password` | Phone accounts recover via new OTP |
| **WhatsApp OTP** | Phase 2 upgrade | Gupshup/MSG91 WA template | Same flow, cheaper delivery |

**Session:** Supabase JWT, 1h access + 30d refresh, auto-rotate. Bearer attached to server functions via `functionMiddleware`. `onAuthStateChange` wired once in `__root.tsx`. Sign-out cancels queries → clears cache → `signOut()` → replace-navigate to `/auth`.

**Account linking:** Same verified phone or email = same `auth.users` row. Never create duplicate accounts on second provider.

**No-login browsing:** All listings, phone numbers, WhatsApp CTAs are visible without login. Login is required only for: save, review, claim offer, chat, post classified, book/order, vendor dashboard.

## Roles (single enum, single table)

```text
app_role enum:
  customer          -- default on signup
  vendor_owner      -- owns a merchant
  vendor_staff      -- works on a merchant, scoped by merchant_id
  delivery_partner  -- Phase 2 (Marketplace/QCommerce)
  city_admin        -- scoped to city_id (moderation, KYC)
  super_admin       -- full platform
```

Tables:
- `user_roles (user_id, role, scope_id?, unique(user_id, role, scope_id))` — `scope_id` = `merchant_id` for staff, `city_id` for city_admin, null for others.
- `has_role(user_id, role, scope_id?)` — SECURITY DEFINER function used in every RLS policy (avoids recursion).

Every new user auto-gets `customer` role via trigger on `auth.users` insert. Vendor role is granted only after Claim/Onboarding approval by city_admin. Admin roles are granted via SQL only (never through UI).

## Feature × Role Matrix (essentials)

| Surface | Customer | Vendor Owner | Vendor Staff | City Admin | Super Admin |
|---|---|---|---|---|---|
| Browse, search, view detail | ✓ | ✓ | ✓ | ✓ | ✓ |
| Save, review (post-lead), claim offer, chat | ✓ | ✓ | — | ✓ | ✓ |
| Orders/Bookings (own) | ✓ | — | — | — | — |
| Business profile edit | — | own | own (limited) | any in city | any |
| Listings/products/services CRUD | — | own | own | flag/remove | any |
| Offers CRUD | — | own | own | flag | any |
| Leads inbox, reviews reply | — | own | own | — | — |
| Analytics | — | own | own (read) | city aggregate | global |
| User management | — | — | — | view + suspend | full |
| Vendor approval / KYC | — | — | — | own city | any |
| Category & taxonomy | — | — | — | — | ✓ |
| Content (blog, editorial) | — | — | — | own city | ✓ |
| Feature flags, rate limits | — | — | — | — | ✓ |

## Permissions (CRUD verbs per role)

Convention: **View / Create / Edit / Delete / Approve / Manage**.

- **Customer:** View public data; Create reviews, saves, claims, orders, bookings, classified listings (own); Edit/Delete own only; no Approve; Manage own profile.
- **Vendor Owner:** All Customer perms + Create/Edit/Delete listings/offers/products/services **for own merchant**; Reply to reviews on own merchant; Manage staff (invite/remove) on own merchant; View own analytics.
- **Vendor Staff:** View + Create + Edit on assigned merchant; Cannot Delete listings, cannot manage staff, cannot access billing.
- **City Admin:** View all in scope city; Edit/flag content in city; Approve vendor claims + KYC in city; Suspend users in city; Cannot change platform config.
- **Super Admin:** All of the above, all cities; Manages roles, categories, feature flags, rate limits, secrets rotation requests.
- **Delivery Partner (P2 placeholder):** View assigned orders; Update status; No access to other data.

## Ownership Rules (enforced in RLS)

- Merchant-owned rows: `merchant_id IN (SELECT merchant_id FROM merchant_members WHERE user_id = auth.uid())`.
- User-owned rows (reviews, saves, orders, classifieds, applications): `user_id = auth.uid()`.
- City-scoped rows: `city_id = ANY(SELECT scope_id FROM user_roles WHERE user_id = auth.uid() AND role = 'city_admin')` OR `has_role(auth.uid(),'super_admin')`.
- Public read tables (listings, reviews, blog): `TO anon, authenticated USING (status = 'published')`. Owner sees own drafts via second policy `USING (user_id = auth.uid())`.
- Write policies always separate from read; never rely on RLS alone — Zod-validate every server-fn input.

## Session Security

- JWT in `localStorage` (Supabase default); httpOnly cookie mirror for SSR reads via `@supabase/ssr` (already scaffolded).
- Refresh rotation on every use; revoke on password change and manual sign-out.
- `getUser()` (not `getSession()`) for any server-side identity trust decision.
- Sensitive actions (change phone, add staff, delete listing, admin actions) require **re-auth OTP** if last auth > 30 min ago.
- Multi-device: allowed; per-device session list visible in Account → Security; "Sign out other devices" button.
- Auto-logout after 60 days inactive.

## OTP Verification Rules

- 6-digit numeric, 5-min TTL, single-use.
- Same phone: max 3 OTP requests / 15 min, 10 / day.
- Max 5 wrong attempts → 30-min cooldown.
- Never surface "user exists" vs "user new" on OTP request — enumeration-safe.
- Phone change flow: OTP to OLD number + OTP to NEW number (dual-verify).

## Basic Rate Limiting (server-side, per user + per IP)

| Action | Limit |
|---|---|
| OTP request | 3 / 15min / phone, 20 / hour / IP |
| Login attempt (email) | 5 / 15min then captcha |
| Review submit | 3 / day / user, 1 per merchant |
| Claim business | 2 / day / user |
| Classified post | 5 / day / user (verified phone) |
| WhatsApp CTA click | 30 / min / IP (bot guard) |
| Report/Flag | 10 / day / user |
| Contact form / lead | 5 / hour / IP per merchant |

Implementation: Postgres table `rate_limit(key, window_start, count)` with `check_rate_limit()` SECURITY DEFINER function called from every mutating server-fn.

## Vendor Onboarding & Approval Flow

1. Phone OTP → auto `customer` role.
2. "List your business" → 5-step form (name, category, locality, hours, photos).
3. Row inserted in `merchant` with `status='pending'`; grants `vendor_owner` role scoped to that merchant immediately (so they can edit while pending).
4. City Admin sees pending queue → verifies (call/doc) → `status='approved'` → listing goes public.
5. Rejected → vendor gets reason via WhatsApp + email; can resubmit.
6. Claim existing business: OTP to listed phone OR document upload → same admin queue.

## Route Protection Map

- `src/routes/*` — public (listings, blog, detail, auth pages).
- `src/routes/_authenticated/*` — signed-in only (saved, orders, bookings, profile, notifications).
- `src/routes/_authenticated/vendor/*` — additional `beforeLoad` checks `vendor_owner` OR `vendor_staff` role; scopes queries to merchant.
- `src/routes/_authenticated/admin/*` — checks `city_admin` OR `super_admin`.
- `/reset-password` — public (required for email recovery).
- All API server-fns use `requireSupabaseAuth` middleware except explicit public reads.

## Notifications (auth-adjacent essentials)

Channels: WhatsApp (primary), Push (PWA), In-app inbox, Email (transactional only).
Triggers: OTP, order status, booking confirmed, review reply, claim approved, offer expiring, price drop on saved.
User controls: per-channel toggle in Account → Notifications; regulatory ones (OTP, order) non-optional.

## Multi-City Readiness

- Every user has a `preferred_city_id` on `profile` (nullable, defaults from IP geo).
- `city_admin` role's `scope_id` = city_id → single admin per city, easily forkable.
- No subdomains, no per-city builds — city is a URL param + query filter.
- Adding Bhilai/Bilaspur = insert city row + assign admin. Zero code.

## What We Deliberately Skip (MVP)

- MFA/TOTP (offer to admins only, Phase 2)
- SSO/SAML
- Fine-grained per-permission RBAC (verb×resource matrix) — the 6-role model is enough for 12 months
- Passwordless magic links (OTP covers it)
- Passkeys (Phase 2 when >5% desktop admin traffic)
- Custom OAuth apps for third-party vendor tools
- Impersonation ("Login as user") for support — replace with read-only support view

## Pre-Build Checklist

- [ ] Enable Lovable Cloud
- [ ] Configure Supabase Auth: Phone (MSG91), Google, Email; HIBP on
- [ ] Create `app_role` enum + `user_roles` + `has_role()` + trigger for default `customer`
- [ ] Create `profiles` table (phone, name, avatar, preferred_city_id, language)
- [ ] Create `merchant_members(merchant_id, user_id, role)` for staff scoping
- [ ] Rate-limit table + function
- [ ] `/auth`, `/auth/callback`, `/reset-password` routes (public)
- [ ] `_authenticated` layout (integration-managed)
- [ ] Root `onAuthStateChange` wired once
- [ ] Sign-out hygiene helper
- [ ] Admin bootstrap: seed first super_admin via SQL migration


---

# Search & Discovery Architecture (Lightweight)

Guiding rule: **one index, one search box, per-module facets.** Never a separate search per vertical.

## Universal Search Model

Single Postgres table `search_doc` (materialized from all modules) with columns:
`id, module, city_id, neighborhood_id, title, subtitle, body, category, price_num, rating, geog(point), status, boost, updated_at, tsv (tsvector), embedding (vector, P2)`.

- Populated via `AFTER INSERT/UPDATE` triggers on each source table (listing/product/service/property/rental/classified/restaurant/job/event/offer/article).
- `tsv` = weighted FTS: `A` title, `B` category+neighborhood, `C` body. English + Devanagari + trigram (`pg_trgm`) for typos + Hindi transliteration.
- Query pipeline: **exact prefix → FTS + trigram → embedding (P2) → boost by (distance, rating, verified, freshness, paid boost)**.
- One SQL function `search(q, city, module?, filters?, near?, limit, offset)` returns paginated results in <100ms for 100k rows.

## The Single Search Box

Always visible: top of home, sticky on scroll, bottom-nav FAB on mobile opens full-screen.
Structure: `[scope chip ▾] [ input ] [ mic ] [ ✕ ]`.
- **Scope chip:** All (default), Shops, Food, Services, Property, Rentals, Buy/Sell, Jobs, Events, Offers, Blog. Persists per session.
- **NL parser (lightweight, no LLM in MVP):** rules for `near me`, `under ₹X`, `open now`, `in <neighborhood>`, `top rated`, cuisine words → converts to filters. LLM parser is P2 fallback.
- **Empty state:** Recent · Trending · Popular categories · "Try 'plumber near me'".

## Instant Search (mobile-first)

- Debounce 150ms, cancel in-flight on new keystroke.
- Server returns **grouped results**: top 3 per module + "See all in <module>" link.
- Result row: thumbnail · title · module tag · one meta line (distance • rating • ₹).
- ≤ 8 rows above the fold; virtualize the rest.
- Zero layout shift — reserve row heights via skeleton.
- Keyboard: ↑↓ Enter Esc; Tab cycles scope chips.

## Suggestions

Three tiers, merged and deduped:
1. **Recent** (last 10 per device, localStorage; synced to server when signed in).
2. **Popular** (7-day rolling top queries per city; cached hourly).
3. **Autocomplete** (title-prefix from `search_doc`, city-scoped).
Also surface **entity chips** — "Restaurants in Shankar Nagar", "Plumbers open now" — that pre-apply filters instead of running a text query.

## Voice Search (P2 placeholder)

Web Speech API on mic tap → transcribes → runs same NL parser. Hindi + English locales. No custom model.

## AI Search Ready (from day 1)

- Every commercial page ships **AnswerBlock** (structured Q→A block) + **FAQ schema**.
- `llms.txt` at root + `llms-full.txt` (auto-generated nightly, lists all public URLs with 1-line descriptions).
- JSON-LD per page type: LocalBusiness / Restaurant / Product / Service / RealEstateListing / JobPosting / Event / Offer / Article / BreadcrumbList / FAQPage / Review / AggregateRating.
- Semantic HTML, H1 per page, canonical URL, hreflang (`en`, `hi`).
- No JS-only content — SSR every listing card, price, phone, hours.
- Stable URLs: `/raipur/<module>/<category>/<slug>` — never hash routes, never query-only pages.
- Public API endpoint `/api/public/search.json?q=...&city=raipur` for AI crawler ingestion (rate-limited, safe columns only).

## Filters (per-module, shared UI)

Shared shell: bottom-sheet on mobile, left-rail on desktop, applied-chips row above results, "Apply (N results)" sticky button, "Clear all" link, remembered per user per module.

Universal filters:
- **Category** (per module taxonomy)
- **Location:** City → Area → Locality → Landmark → Pincode (cascading)
- **Distance:** Any / 1 / 3 / 5 / 10 km (needs geo permission)
- **Price:** slider + preset chips (₹ / ₹₹ / ₹₹₹ / ₹₹₹₹)
- **Rating:** 4.5+ / 4+ / 3.5+
- **Open Now** (uses `hours` JSONB + `now() at time zone 'Asia/Kolkata'`)
- **Verified** toggle
- **Availability:** date/time picker for Services/Rentals/Restaurants/Events
- **Sort:** Recommended (default), Nearest, Top rated, Newest, Price ↑↓, Most reviewed

Per-module extras (already defined in Module Plan): BHK, cuisine, veg/non-veg, experience level, condition, etc.

URL contract: every filter is a search param via `zodValidator + fallback` (never `.catch`), so results are shareable and back-button works.

## Local Search Hierarchy

`city → area → locality → landmark → pincode` stored as normalized rows.
- Every listing has `city_id + neighborhood_id + landmark_id? + pincode? + geog(point)`.
- URL slug always includes city + optional neighborhood: `/raipur/shankar-nagar/salons`.
- "Near me" prompts geolocation once; falls back to selected neighborhood; falls back to city centroid.
- Landmark search ("near Magneto Mall") uses trigram match on `landmark.name` → radius query.
- Pincode filter maps pincode → set of neighborhoods (Raipur has ~40 pincodes).

## Discovery Surfaces

All powered by materialized views refreshed every 15 min; no live compute.

- **Trending** — most-viewed listings in last 24h per module, per city. Editorial pin option.
- **Nearby** — geo-sorted from user pin; hides if geo denied.
- **Featured** — paid + editorial pick; capped at 3 per rail, always labeled.
- **Recommended** — MVP: same-category as last viewed + high rating. P2: embedding similarity.
- **Recently viewed** — localStorage (device) + `user_events` (signed-in), last 20, deduped.
- **Similar listings** — on detail pages: same category + neighborhood + ±30% price band, exclude current.

## Ranking Signal Weights (v1)

```text
score = 1.0 * text_rank
      + 0.6 * (rating - 3)
      + 0.4 * log(reviews + 1)
      + 0.8 * verified_flag
      + 0.5 * open_now
      + 0.7 * (1 / (1 + distance_km))
      + 0.4 * freshness_decay(updated_at)
      + boost_paid (capped at +0.5, labeled)
```
All weights live in one config row (`ranking_weights`) so tuning is a UPDATE, not a deploy.

## Performance Budgets

- Search TTFB ≤ 200ms P95 up to 100k docs (single Postgres, GIN + GiST indexes).
- Result JSON ≤ 15KB per page (20 items).
- Full-screen search route ≤ 60KB JS incremental.
- Cache: CDN caches anonymous search JSON for 30s per (q, city, filters); user-personalized results bypass cache.

## Analytics (search-specific, essentials only)

Events: `search_submitted (q, scope, city, has_geo)`, `search_result_click (rank, module, id)`, `search_zero_result (q)`, `filter_applied (key, value)`, `sort_changed`, `voice_used`.
Weekly report: top 100 queries, top 20 zero-result queries → editorial team fills gaps (creates missing listings or Best-of articles).

## Anti-Abuse

- Per-IP 60 queries/min; per-user 200/min.
- Query length capped at 100 chars.
- Reject `<script`, control chars server-side.
- Zero-result spam (>50/day from same IP with random strings) → soft-block.

## Multi-City Readiness

City is a mandatory param on every search call. Adding Bhilai = insert `city` row + seed listings; the search function, indexes, and UI unchanged. No per-city index, no per-city deploy.

## What We Deliberately Skip (MVP)

- Elasticsearch / Meilisearch / Algolia — Postgres FTS + trigram covers first 100k listings and first 3 cities.
- Vector search (P2 when >200k docs OR AI Overview traffic > 10%).
- Personalized ranking model (P3, needs signal volume first).
- Query rewriting via LLM at request time (cost + latency; use rule-based NL parser).
- Voice search custom model — Web Speech API is enough.
- Saved searches with alerts (P2).

## Pre-Build Checklist (Search module)

- [ ] `search_doc` table + triggers from every source table
- [ ] GIN index on `tsv`, GiST on `geog`, btree on `(city_id, module, status)`
- [ ] `search()` SQL function with pagination + filters
- [ ] `/api/public/search.json` server route (rate-limited)
- [ ] Global `<SearchBar>` component + full-screen route `/search`
- [ ] `zodValidator` search params on listing routes (q, filters, sort, page)
- [ ] Rule-based NL parser (`near me`, `under X`, `open now`, `in <hood>`)
- [ ] Recent / Popular / Trending materialized views + hourly refresh
- [ ] Analytics events wired
- [ ] `llms.txt` + `llms-full.txt` generator (nightly cron via `pg_net` → server route)
- [ ] JSON-LD emitters for LocalBusiness / Product / Restaurant / Property / Job / Event / Offer / Article


---

# Vendor Dashboard & CRM Architecture (Lightweight)

Guiding rule: **one dashboard, module-agnostic.** A single vendor UI serves shop owners, restaurants, service pros, property agents, employers, and event organisers. Modules light up based on the merchant's enabled verticals. No per-vertical dashboard.

## Information Architecture

```text
/vendor
├── Overview                (today snapshot, action items)
├── Business                (profile, hours, delivery areas, photos, staff)
├── Catalog                 (listings/products/services/menu/rooms — kind-driven)
├── Inbox                   (leads + chat + WhatsApp threads, unified)
├── Orders & Bookings       (only shown if module enabled)
├── Customers (CRM)         (contacts, notes, tasks, follow-ups)
├── Reviews                 (list, reply, flag)
├── Marketing               (offers, coupons, featured, campaigns)
├── Analytics               (visitors → conversion funnel)
├── Notifications           (feed + preferences)
└── Settings                (payments, subscription, integrations, team)
```

Navigation: left sidebar on desktop (collapsible), bottom-tab (Home · Inbox · Catalog · Sales · More) on mobile. Sticky "+ Add" FAB opens contextual creator (offer / listing / product / staff).

## Overview (the home screen)

Above-the-fold, one screen, no scroll on mobile:
- **Today strip:** Views · Calls · WhatsApp clicks · Leads · Orders · Revenue (₹). Each is tap-through.
- **3 action cards (max):** "2 reviews awaiting reply", "1 offer expires today", "5 new leads unread". Dismissible.
- **This week sparkline** (views vs leads).
- **Quick actions:** Create offer · Add listing · Post story photo · Boost featured.
- **Setup progress bar** until profile score = 100% (photos, hours, description, verified badge, first offer).

## Business Profile

One editable page with sections; auto-saves per field.
- Basics: name, category, tagline, description (with AI-suggest button, P2).
- Location: address, map pin, service radius (Services), delivery zones (Restaurants/QCommerce).
- Working hours: 7-day grid + holidays + "Closed today" toggle.
- Media: cover, logo, gallery (drag-reorder, 20 max), menu PDF.
- Contact: phone (verified), WhatsApp number, email, website, social.
- Trust: verified badge (submitted docs status), claim status, GST optional.

## Catalog (single primitive, per-module facets)

One list view + one editor drives every kind: `listing | product | service | menu_item | room | property | rental_item | job_post | event`. The editor renders fields from the same `attribute_schema` (Zod) the public site uses — no duplicate forms.

Row: photo · title · price · status (Draft/Live/Paused/Expired) · views (7d) · CTA.
Bulk: publish/pause/delete, price ±%, duplicate to another category.
Import: CSV for products, Google Business Profile pull for basics.

## Inbox (unified leads + chat)

Single thread list, filters: All · Unread · WhatsApp · Call · Chat · Booking · Order.
Every lead event auto-creates or appends to a thread keyed by phone:
- Call button click → "Missed call lead" row.
- WhatsApp click → "WA opened" row + prefilled message log.
- Chat message (Buy&Sell/Services) → real-time thread.
- Contact form → row with message.
Actions per thread: Reply (in-app or WA deep-link), Mark done, Assign to staff, Add note, Set follow-up, Convert to Customer.
Reply templates: 6 defaults + custom, `{{name}} {{business}} {{price}}` variables.

## Orders & Bookings

Shown only when Marketplace / QCommerce / Restaurants / Services / Rentals / Events is enabled.
Kanban columns per module: `New → Confirmed → In progress → Ready → Completed → Cancelled`. Drag to move; each move fires WhatsApp/SMS to customer (template configurable).
Row: order#, customer name+phone, items summary, ₹, ETA, source (web/WA/call).
Detail: itemized, timeline, refund action, print bill (58mm/80mm thermal-ready), reassign staff.

## CRM (essentials only)

Not Salesforce. Just enough to never lose a lead.

Entities:
- **Contact** — auto-created from any lead event. Fields: name, phone, WA, email, tags, source, city, lifetime value, first/last interaction.
- **Note** — freeform, timestamped, per contact.
- **Task** — title, due date, assignee, done flag.
- **Follow-up** — task with `remind_at` → WhatsApp/push reminder to vendor.
- **Call log** — auto from tel: clicks + manual entry (duration, outcome).
- **WhatsApp log** — every WA CTA click logged; template used stored.
- **Email history** — transactional + manual sends (P2 for campaigns).
- **Lead status** — `new · contacted · qualified · won · lost` (5 values, hardcoded).

Views:
- **Customer list** — search, filter by status/tag/source, CSV export.
- **Contact detail** — timeline of every touch (calls, WA, orders, reviews, bookings, notes, tasks).
- **Follow-ups today** — top-of-inbox banner.

No sales pipelines/deals/opportunities in MVP. Add when > 5% of vendors ask.

## Sales

- Cards: Today · This week · This month · vs previous period (Δ%).
- Bar chart: daily revenue, last 30 days.
- Tables: Top 10 products · Top 10 services · Top staff (if orders assigned).
- Filters: date range, source (web/WA/call), staff, category.
- Export CSV; print daybook.

All data comes from `order`, `booking`, and `lead_event` — no separate sales DB.

## Marketing

- **Offers** — create from template (flat/%/BOGO/coupon), expiry, per-user cap, applies to (all/list). Preview + publish. Live status.
- **Coupons** — code, discount, min order, usage cap, per-user cap, expiry, applicable listings.
- **Featured Listings** — paid slot booking: pick listing → pick surface (home rail / category top / neighborhood) → pick days → pay → live. Slots are limited & priced per city.
- **WhatsApp Campaign** (P2) — template picker, audience (all customers / by tag / by last-order-days), scheduled send via Gupshup/MSG91. Opt-in required.
- **Email Campaign** (P2) — same shape, Resend/SES.
- **Story Photos** (small win) — 24h photo posts on storefront + neighborhood feed. Free.

## Analytics (funnel-first, not vanity)

Single funnel per listing and per merchant:
`Impressions → Views → Actions (call/WA/save/directions) → Leads/Orders → Revenue`.

Cards: Visitors, Views, CTR, Actions, Leads, Orders, Revenue, Conversion %.
Charts: 30-day line, source split (organic/search/social/paid), device split.
Tables: Top listings, top search queries that surfaced me, top neighborhoods sending traffic.
Insights strip (rule-based MVP, AI in P2): "Your Fri–Sun views dropped 22%", "3 competitors added offers this week", "Adding photos boosts leads 35%".

## Notifications

Feed + preferences (per channel: WA / push / email / in-app):
- Lead received
- Review posted / reply approved
- Order status change
- Offer expiring in 24h
- Featured slot ending
- Payment received / payout
- Weekly summary email (Mon 9 AM)

Regulatory (payments, KYC, policy) always on.

## Settings

- **Business details** (same as profile; convenience link).
- **Working hours & holidays.**
- **Delivery / service areas** (polygon on map or pincode list).
- **Payments** — payout account (bank/UPI), GST toggle, invoice prefix. Razorpay/UPI as gateway (P2).
- **Subscription** — Free / Growth / Pro plan; feature gates (listings limit, staff seats, campaign quotas). Managed via `subscription` table + Razorpay/Chargebee (Chargebee connector available). Grace period + dunning.
- **Staff Management** — invite via phone, role (Owner/Manager/Staff), scoped to this merchant only (see Auth plan). Max seats per plan.
- **Integrations** — WhatsApp Business number, Google Business Profile, Instagram (P2), webhooks (P3).
- **Danger zone** — export data, delete business.

## Roles inside Vendor UI

Reuses `vendor_owner` + `vendor_staff` from Auth plan. Staff perms:
- Owner: everything, incl. billing & staff.
- Manager: catalog, orders, marketing, CRM. No billing, no staff.
- Staff: inbox, orders (their assignments), CRM notes. No pricing, no marketing.
All enforced by RLS `merchant_members(merchant_id, user_id, role)` + `has_role()`.

## AI Features (Future-Ready hooks, off by default)

Wire the surfaces now, ship behind feature flag:
- **AI Product Description** — button in catalog editor → Lovable AI Gateway (`google/gemini-3-flash-preview`) → suggest 2 variants → vendor edits/accepts.
- **AI SEO Suggestions** — analyses listing title + description + top city queries → suggests better title, tags, FAQ answers.
- **AI Reply to Reviews** — one-click draft, tone selector (Grateful / Apologetic / Professional). Never auto-send.
- **AI Business Insights** — weekly summary email in plain Hindi + English, generated from analytics deltas.
All AI calls server-side via `createServerFn`, rate-limited per merchant, cost capped monthly.

## Data Model Additions (thin)

```text
merchant                (existing)
merchant_members        (existing — for staff scoping)
listing / product / ... (existing — catalog kinds)
lead_event              (existing — every call/WA/form/chat click)
thread + message        (existing — chat & inbox unified)
contact                 (NEW — CRM entity, keyed by phone, per merchant)
note                    (NEW — freeform per contact)
task                    (NEW — assignee, due, done)
call_log, wa_log        (NEW — thin logs; can be views over lead_event)
offer, coupon           (existing)
featured_slot           (NEW — surface × dates × price)
subscription, invoice   (NEW — plan + billing)
notification            (NEW — feed rows)
```

Analytics uses materialized views over `page_view + lead_event + order + booking`, refreshed every 15 min. No separate analytics DB in MVP.

## Performance & UX Budgets

- Overview page ≤ 150KB JS, TTI ≤ 2.5s on 3G.
- Every table paginated at 25 rows, virtualized above 100.
- Optimistic updates for status changes, offer publish, task done.
- Offline-safe write queue for Inbox replies (retries when online).
- Mobile: bottom-sheet editors, sticky primary CTA, single-hand thumb zone.

## What We Deliberately Skip (MVP)

Full sales pipeline / deals, custom fields on contacts, workflow automations, form builder, integrations marketplace, in-app phone calling, video KYC, loyalty programs, POS integration, multi-outlet consolidation (single outlet per merchant in MVP; multi-outlet via `outlet` table in P2), advanced RBAC beyond 3 roles, custom dashboards.

## Pre-Build Checklist (Vendor module)

- [ ] `_authenticated/vendor` layout with role check (`vendor_owner|vendor_staff`)
- [ ] Merchant switcher (staff of multiple merchants)
- [ ] Overview page with today snapshot server-fn
- [ ] Catalog list + editor driven by `attribute_schema`
- [ ] Inbox: thread list + detail, WhatsApp deep-link, templates
- [ ] Orders/Bookings kanban (module-gated)
- [ ] CRM: contact / note / task / follow-up tables + RLS
- [ ] Sales cards + 30-day chart from materialized view
- [ ] Offers/Coupons/Featured creators
- [ ] Analytics funnel per listing + per merchant
- [ ] Notification feed + per-channel prefs
- [ ] Settings: hours, areas, payouts, staff invites, subscription
- [ ] AI action buttons wired to server-fn, gated by feature flag
- [ ] All tables have RLS scoped by `merchant_members`; Zod on every mutation; rate limits on invites, campaigns, AI calls

---

# Vendor Dashboard & CRM v2 — Detailed Blueprint

## 0. Design Principles
- **One dashboard, many verticals.** Same shell for Shop, Restaurant, Service, Property, Job — sections toggle by `merchant.vertical` + capability flags.
- **Mobile-first.** Vendor is on a phone in the shop. Bottom-tab nav on mobile; left-rail on desktop. Every primary action ≤ 2 taps from `/dashboard`.
- **Lightweight.** No pipelines, no Kanban, no email builder in MVP. WhatsApp is the primary rail.
- **Reuse.** Same `ListingCard`, `DataTable`, `EmptyState`, `MetricCard`, `Sheet`, `FilterBar` used across all sections.
- **Progressive disclosure.** Overview → drill-down. No section > 1 screen of primary info.

---

## 1. Information Architecture

Bottom-tab (mobile) / left-rail (desktop) — 5 tabs only, everything nests inside:

```
Home        → /dashboard              (Overview)
Catalog     → /dashboard/catalog      (Listings/Products/Services/Rooms — vertical-aware)
Inbox       → /dashboard/inbox        (Leads + WhatsApp + Chat + Reviews to reply)
Orders      → /dashboard/orders       (Orders + Bookings unified)
More        → /dashboard/more         (CRM, Sales, Marketing, Analytics, Settings, Staff, Subscription)
```

Why 5: matches consumer app pattern; vendor learns nothing new. All 14 requested sections live inside these five without duplication.

---

## 2. Section-by-Section

### 2.1 Overview (`/dashboard`)
Above-the-fold on a phone:
- **Today snapshot**: New leads, unread messages, pending orders, today's revenue (4 `MetricCard`s).
- **Action queue**: "Reply to 3 leads", "Confirm 2 bookings", "Approve review reply" — tap → deep-links into Inbox/Orders.
- **Weekly sparkline**: Views · Leads · Revenue (single chart, tab-switch metric).
- **Nudges**: profile completion %, "Add 3 more photos to rank higher", subscription expiry.

No vanity KPIs. Every card links to an action.

### 2.2 Business Profile → lives inside Settings
- Name, category, address (map pin), hours, photos, description, contact, social, GST.
- **Verification badge state**: Unverified → Pending → Verified.
- Editable in one long form split into accordions; autosave per field.

### 2.3 Catalog (`/dashboard/catalog`)
One unified CRUD for the merchant's "sellable things":
- Vertical decides label: **Products** (shop/marketplace), **Services** (services/salon), **Menu items** (restaurant), **Listings** (property/rentals/jobs/events), **Rooms** (hotel).
- Table on desktop, card list on mobile. Bulk actions: publish, unpublish, feature, delete.
- Row → sheet with all fields (title, price, photos, availability, attributes JSONB, SEO slug).
- Import CSV in Phase 2; single-form only in MVP.

### 2.4 Orders + Bookings (`/dashboard/orders`)
Same table, `type` column distinguishes.
- Filters: status (new/confirmed/ready/completed/cancelled), date range, channel (web / WhatsApp / phone).
- Row → detail sheet with customer, items, amount, notes, status timeline.
- Status change → WhatsApp template auto-sent to customer.
- MVP does not include payment capture — mark as "Paid offline" toggle.

### 2.5 Inbox (`/dashboard/inbox`) — the CRM's front door
Unified thread list combining:
- **Leads** (contact form / "Get quote" / "Check availability")
- **WhatsApp** messages (via BSP webhook)
- **Review reply queue**
Left: thread list with unread badge. Right: conversation + right-side **Contact panel** (name, phone, past orders, tags, notes, tasks). This IS the CRM UI — no separate CRM screen.

### 2.6 CRM (inside More → `/dashboard/crm`)
Thin layer, three tabs:
- **Contacts**: searchable list, source, last activity, tags, lifetime value.
- **Follow-ups**: contacts with a `next_follow_up_at` — today / this week / overdue.
- **Tasks**: simple todo tied to a contact ("Call Ravi Tue 4pm").
Notes, call logs, and email history are shown on the Contact detail page, not as separate top-level screens.

**Explicitly OUT of MVP**: pipeline stages, deal amounts, custom fields, automations. Add only if 20%+ vendors ask.

### 2.7 Reviews (inside Inbox tab or `/dashboard/reviews`)
- List with filter: unanswered / low-rating / flagged.
- Reply inline. AI-suggested reply behind feature flag.

### 2.8 Marketing (`/dashboard/marketing`)
Three cards only:
- **Offers** — create % or ₹ off, valid dates, applicable items, redemption cap.
- **Coupons** — code-based (share on WhatsApp/social).
- **Featured Listings** — pay to boost a listing in home rail / category top.
WhatsApp/Email campaigns explicitly marked **Phase 2** with "Coming soon" state.

### 2.9 Sales (`/dashboard/sales`)
One page, tab-switch: Day / Week / Month.
- Revenue, orders, AOV, top 5 products, top 5 services.
- Export CSV. No cohort / retention charts in MVP.

### 2.10 Analytics (`/dashboard/analytics`)
Funnel-first, not chart-zoo:
```
Impressions → Profile views → Contact clicks → Leads → Orders → Revenue
```
- Conversion rate at each step.
- Popular listings table (views, CTR, conversion).
- Traffic sources (Search, Direct, WhatsApp, Social) — read-only.
- Date-range picker; compare-to-previous toggle.

### 2.11 Settings (`/dashboard/settings`)
Accordion list — each is a small form:
- Business details · Working hours (with holiday overrides) · Delivery areas (polygon or radius) · Payment settings (UPI VPA, bank for later payouts) · Staff · Subscription · Notifications preferences.

### 2.12 Staff Management (`/dashboard/settings/staff`)
- Invite by phone → OTP → joins as `vendor_staff` under this merchant only.
- Roles: Owner, Manager, Staff (view-only). Backed by `merchant_members(role)` + RLS.
- Activity log for auditability.

### 2.13 Subscription (`/dashboard/settings/subscription`)
- Free / Pro / Growth tiers. Feature-gates: number of listings, featured slots, AI credits, staff seats.
- Payment via Razorpay/Stripe in Phase 2; manual invoice in MVP.

### 2.14 Notifications (`/dashboard/notifications` + bell icon)
- In-app feed + push (Web Push / FCM) + WhatsApp fallback.
- Events: new lead, new order, low stock, review, subscription events.
- Per-event channel preference.

---

## 3. Data Model (delta over existing)

Reuse existing merchant/listing tables. Add only:
- `contacts(id, merchant_id, phone, name, email, source, tags[], first_seen_at, last_activity_at, ltv, notes_count)`
- `interactions(id, merchant_id, contact_id, type[lead|order|whatsapp|call|email|note|task], payload jsonb, occurred_at)`
- `tasks(id, merchant_id, contact_id, title, due_at, status, assignee_user_id)`
- `offers`, `coupons`, `featured_slots` — as per existing plan.
- `merchant_members(merchant_id, user_id, role, created_at)` — scoping.
- `notifications(id, user_id, merchant_id, kind, payload, read_at)`.

All new tables: RLS via `has_merchant_access(auth.uid(), merchant_id)` security-definer. `GRANT` blocks per rulebook.

---

## 4. AI Hooks (Feature-Flagged, Phase 2)
- `ai.description` — generate product/service copy from title + attributes.
- `ai.seo` — suggest slug, meta, tags.
- `ai.review_reply` — draft reply matching tone; vendor edits before send.
- `ai.insights` — weekly digest ("Bookings dropped 18% — 2 competitors added lunch offers").
All routed via Lovable AI Gateway; each call metered against subscription AI credits.

---

## 5. Reusable Components (add to Design System)
`MetricCard`, `ActionQueueItem`, `ThreadList`, `ContactPanel`, `StatusPill`, `SectionAccordion`, `FunnelChart`, `TimeRangeTabs`, `EmptyState` (with vertical-specific illustration), `FeatureLockedCard` (for gated tiers).

No new primitives — all compose from existing shadcn + `ListingCard` variants.

---

## 6. Performance & Scale Rules
- Dashboard shell code-split from public app (`/dashboard/*` chunk ≤ 200KB gz).
- Server-driven pagination (25/page) on every list. Cursor-based, not offset.
- All metrics read from **daily rollup tables** (`merchant_daily_stats`) — never aggregate raw events at request time.
- Realtime only on Inbox threads; everything else polls on focus.

---

## 7. Security & Multi-tenancy
- Every server fn: `requireSupabaseAuth` + `has_merchant_access(auth.uid(), :merchant_id)` guard.
- Staff scoped: `merchant_members.role = 'staff'` gets read-only on Orders/Analytics, no Settings/Subscription.
- Rate limits: coupon creation 50/day, WhatsApp sends per BSP quota, review replies 100/day.
- Audit log for Settings, Subscription, Staff changes.

---

## 8. MVP Cut-line

**In MVP**: Overview, Catalog (single vertical per merchant), Orders (manual status), Inbox (Leads + WhatsApp inbound), Reviews reply, Offers, Coupons, Sales (day/week/month), Analytics (funnel + popular listings), Settings (profile/hours/staff), Notifications (in-app + push).

**Phase 2**: Featured Listings payments, Subscription billing, WhatsApp/Email campaigns, AI features, CSV import, delivery-area polygons, payouts.

**Phase 3**: Multi-outlet under one merchant, franchise console, API access.

---

## 9. Build Checklist (before coding dashboard)
- [ ] `merchant_members` + `has_merchant_access()` shipped and tested.
- [ ] `contacts` + `interactions` schema with RLS + grants.
- [ ] `merchant_daily_stats` rollup job scheduled.
- [ ] `/dashboard` route under `_authenticated` with 5-tab shell (mobile + desktop).
- [ ] `MetricCard`, `ThreadList`, `ContactPanel`, `FunnelChart` added to component library.
- [ ] WhatsApp BSP webhook route `/api/public/webhooks/whatsapp` with signature verify.
- [ ] Notification fan-out server fn (in-app + push + WhatsApp fallback).
- [ ] Feature-flag registry for AI hooks + Phase 2 items (locked-state UI ready).
- [ ] Vendor onboarding lands on Overview with empty-state action queue ("Add first listing", "Add hours", "Invite staff").

---

# Admin Dashboard Architecture (Lightweight)

Goal: one operator console that runs the whole marketplace — moderation, business ops, content, orders, growth — without duplicating the vendor stack. Scoped by role and city so the same shell serves Super Admin, City Admin, Moderator, Content Manager, and Support Staff.

## 1. Design Principles

- **One shell, role-scoped views.** Same layout for every admin; RBAC hides/greys sections rather than forking dashboards.
- **Reuse vendor primitives.** `ListingCard`, `DataTable`, `FilterBar`, `StatCard`, `Inbox` are shared with the vendor app — admin just gets wider scopes and moderation actions.
- **Queue-first, not menu-first.** Home is a work queue (pending approvals, reports, refunds) not vanity charts. Charts live one tab deeper.
- **City is a first-class filter.** Every list, chart, export accepts `city_id`; Super Admin sees "All cities", City Admin is locked to their city.
- **Mobile-usable, desktop-optimized.** Approvals, block/unblock, and report triage must work on a phone. Deep analytics/exports are desktop-first.
- **No destructive action without audit.** Every write (approve, block, refund, edit) writes to `admin_audit_log` with actor, target, before/after, reason.

## 2. Navigation (5 sections + Settings)

Collapsed left rail (desktop) / bottom sheet (mobile). Top-level capped at 6 to avoid menu sprawl.

1. **Home** — Overview, work queues, alerts.
2. **People** — Customers, Vendors, Vendor Approvals, Staff, Blocklist.
3. **Business** — Listings across all verticals (Shops, Services, Restaurants, Property, Rentals, Buy & Sell, Jobs, Events) via one polymorphic table filtered by `module`.
4. **Orders & Payments** — Orders, Bookings, Payments, Refunds.
5. **Content & Growth** — Taxonomy (Categories/Sub/Cities/Areas), Blog, Banners, Offers/Coupons, Homepage Sections, Featured, Announcements, Reports.
6. **Settings** — General, SEO, AI, Payments, Notifications, System, Admin Roles.

Analytics is a tab inside Home + inline "Analytics" tabs on People/Business/Orders — not a separate silo (avoids duplicate charts).

## 3. Home / Overview

Single scrollable page, three bands:

- **Band A — Today snapshot (StatCards).** GMV today, orders today, bookings today, new signups (customers + vendors), new listings, active users (24h), refunds pending, reports pending. Each card links to its filtered list.
- **Band B — Work Queues (the real MVP value).** Cards showing *count + oldest age*: Vendor Approvals, Listing Reports, Review Reports, Refund Requests, KYC pending. Click → filtered queue with bulk actions.
- **Band C — Trend strip.** 30-day sparkline for GMV, Orders, New Vendors, Active Users. Popular categories + Top vendors (this week). Growth Overview = WoW / MoM deltas.

Revenue Summary = platform fees + subscription MRR + featured-listing spend, split by city. One number, one chart, drill-down to Payments.

## 4. People

- **Customers**: searchable table (phone/email/name), filters (city, signup date, orders count, blocked). Row → profile drawer with orders, reviews, reports filed, reports against. Actions: block/unblock, reset OTP throttle, soft-delete, impersonate-read-only (Super Admin only, audited).
- **Vendors**: same shape, extra columns (module, plan, listings count, rating, verified). Row → vendor drawer with all listings, orders, payouts, staff, subscription. Actions: verify, suspend, unsuspend, change plan, transfer ownership.
- **Vendor Approvals**: dedicated queue for `merchant.status = pending`. One-screen review: business info, KYC docs, GST, photos. Approve / Reject (reason template) / Request changes (sends WhatsApp). SLA badge (green <24h, red >48h).
- **Staff**: platform staff (admins), NOT vendor staff. Invite by email, assign role + city scope. Vendor staff are managed inside each vendor drawer via `merchant_members`.
- **Blocklist**: unified view of blocked customers + suspended vendors + banned devices/IPs (phase 2). Reason + expiry + audit trail.

## 5. Business Management (polymorphic)

One `AdminListingsTable` filtered by `module ∈ {shops, services, restaurants, property, rentals, buy_sell, jobs, events}`. Columns adapt to the module via a small config map — no per-vertical page.

Universal columns: title, merchant, city/area, status (draft/pending/published/rejected/expired), created, views, leads, reports, rating. Module-specific columns (price, bedrooms, cuisine, salary…) pulled from `business_attributes` JSONB.

Actions: publish, unpublish, reject (reason), feature, un-feature, edit, soft-delete, transfer to another merchant, re-index (rebuild `search_doc`).

Bulk ops: publish/unpublish/feature/reject via checkbox + toolbar. Capped at 100 rows per bulk to protect DB.

## 6. Orders & Payments

- **Orders / Bookings**: unified table with `type` filter. Status timeline drawer (placed → confirmed → fulfilled → completed / cancelled). Admin can force-cancel, mark fulfilled (dispute resolution), attach note. No admin edit of line items — cancel + refund + re-create.
- **Payments**: gateway-level view (Razorpay/UPI). Filters by status, method, gateway, city. Reconciliation flag: unmatched payments (received but no order) highlighted red.
- **Refunds**: queue with SLA. Reason category (vendor-fault / customer-fault / platform-fault) drives who eats the cost. One-click refund via gateway; partial refunds allowed; auto-notify customer via WhatsApp.

## 7. Content & Taxonomy

- **Categories / Sub-categories**: tree editor, drag-reorder, per-module. Slug immutable after publish (SEO), display name editable. Icon + hero image + SEO fields (title, description, H1, FAQ answers for AnswerBlock).
- **Cities / Areas**: seed for multi-city expansion. City = tenant boundary; Area = neighborhood inside a city. Both carry SEO fields + hero image; both feed the `search_doc` scope.
- **Blog**: markdown/MDX editor, cover, author, tags, publish date, canonical URL, JSON-LD Article schema auto-generated. Draft → review → publish workflow (Content Manager drafts, Moderator+ publishes).
- **Banners**: home hero + inline slots. Fields: image, headline, CTA, target URL, city scope, start/end date, priority. Preview on mobile + desktop before publish.
- **Offers/Coupons (platform-wide)**: distinct from vendor coupons. Fields: code, discount, cap, per-user limit, city scope, module scope, dates. Vendor coupons are managed in the vendor dashboard and only listed read-only here.
- **Homepage Sections**: drag-order the rails on the home page per city (e.g., "Trending Restaurants" above "New Properties"). Enable/disable, cap item count, pick data source (trending / editor's pick / manual).
- **Featured Listings**: pool of paid or hand-curated featured items per city + module. Enforces slot cap (e.g., 6 per rail) and rotation.

## 8. Reports & Moderation

One `reports` table with `subject_type ∈ {user, vendor, listing, review}`. Single queue view, filter by type. Row drawer shows: subject snapshot, reporter, reason, prior reports on same subject, moderator notes. Actions: dismiss, warn, hide, remove, escalate. Every action → audit log + notify reporter + notify subject (when appropriate).

Auto-flags feed the same queue: profanity, duplicate content, price outlier, review-velocity anomaly (phase 2 AI hooks).

## 9. Analytics (inline, not siloed)

- **Sales / Revenue**: GMV, take-rate revenue, subscription MRR, refund rate, AOV. Filters: city, module, date range. Cohort view (phase 2).
- **Traffic**: sessions, uniques, top routes, source (organic / direct / referral / social). Uses lightweight self-hosted analytics (Plausible-style) — not Google Analytics — for privacy + speed.
- **Popular Categories / Top Vendors**: leaderboards with WoW delta.
- **Growth Overview**: signup funnel (visit → signup → first order), vendor funnel (signup → approved → first listing → first lead → first order), retention curves.

All charts read from pre-aggregated daily rollup tables (`stats_daily_*`) — never live-aggregate from `orders` on page load.

## 10. Marketing

Same surface as Content & Growth for MVP: Homepage Sections, Featured, Coupons, Announcements (site-wide banner with dismiss + city scope). Push Notifications deferred to phase 2 (needs FCM + service worker + WhatsApp fallback logic).

## 11. Settings

- **General**: brand, support email/phone/WhatsApp, default city, timezone, currency, business hours.
- **SEO**: default title/description templates, robots.txt toggles, sitemap regen trigger, `llms.txt` / `llms-full.txt` regen trigger, canonical host, verification tags.
- **AI**: model selection per feature (description, review reply, moderation, search rewrite), monthly budget cap per feature, on/off flags. Cost dashboard.
- **Payments**: active gateway, fee %, payout schedule, minimum payout, GST config.
- **Notifications**: channel toggles (WhatsApp / SMS / Email / Push), per-event templates, quiet hours.
- **System**: feature flags, maintenance mode (per city), cache invalidate, search re-index, rate-limit thresholds, `admin_audit_log` viewer.

## 12. Admin Roles & Permissions

Extend the 6-role model from the Auth blueprint. Admin sub-roles all sit under a single `platform_admin` umbrella in `user_roles`, differentiated by `scope` (`role`, `city_id`, `permissions[]`).

| Role            | Scope       | Approve vendors | Publish content    | Refund  | Edit settings | Impersonate |
| --------------- | ----------- | --------------- | ------------------ | ------- | ------------- | ----------- |
| Super Admin     | All cities  | Yes             | Yes                | Yes     | Yes           | Read-only   |
| City Admin      | Single city | Yes (own city)  | Yes (own city)     | Yes     | No            | No          |
| Moderator       | City or all | No              | Blog/banner        | No      | No            | No          |
| Content Manager | All cities  | No              | Draft only         | No      | SEO only      | No          |
| Support Staff   | All cities  | No              | No                 | Suggest | No            | No          |

Enforcement: `has_role()` + `has_permission()` security-definer functions + RLS predicates that check `city_id`. Route-level guard in TanStack `_authenticated/admin/`; server functions re-check server-side.

## 13. Data & Performance

- **No new domain tables for admin** — admin reads existing tables (`merchants`, `listings`, `orders`, `reports`, `user_roles`) filtered by city + status.
- **New admin-only tables**: `admin_audit_log`, `stats_daily_*` rollups, `homepage_sections`, `banners`, `platform_coupons`.
- Every list query paginates (cursor), every chart hits a rollup, no `SELECT *`. Bulk actions run through a queued server function, not inline.

## 14. MVP Cut-Line

**Ship P0:**
- Home overview (StatCards + Vendor Approval + Reports + Refunds queues)
- People: Customers, Vendors, Vendor Approval, Blocklist
- Business: unified listings table with publish/unpublish/reject/feature
- Orders + Refunds queue
- Content: Categories, Cities/Areas, Banners, Blog, Platform Coupons, Homepage Sections
- Reports queue
- Settings: General, SEO, Notifications
- Roles: Super Admin + City Admin + Moderator (Content Manager, Support Staff = phase 2)
- `admin_audit_log` from day one

**Defer to P1/P2:** cohort analytics, push notifications, impersonation, auto-moderation AI, IP/device banlist, reconciliation dashboard, AI cost dashboard.

## 15. Pre-Build Checklist

- [ ] Admin routes live under `src/routes/_authenticated/admin/` with `has_role('platform_admin')` guard.
- [ ] Every admin server function calls `requireSupabaseAuth` and re-checks role + city scope.
- [ ] `admin_audit_log` migration exists BEFORE any write action ships.
- [ ] `AdminListingsTable` is the single table component reused across all 8 verticals.
- [ ] City filter wired into every query, chart, export from day one (multi-city ready).
- [ ] All charts read from `stats_daily_*` rollups, never live aggregates.
- [ ] Bulk actions capped and queued.
- [ ] Mobile layout verified for Approvals, Reports, Refunds.
- [ ] No admin route indexed (`robots: noindex` in `head()`).

---

# Payments, Orders & Wallet Architecture (Lightweight)

Goal: one payments spine that serves every vertical (Marketplace, Q-Commerce, Restaurants, Services, Property, Rentals, Events) without duplicating gateway code, ledger logic, or reconciliation. Money is always a double-entry ledger, orders/bookings share a single lifecycle, and the vendor payout runs on the same rails.

## 1. Principles

- **One gateway abstraction, one PSP.** Razorpay (UPI + Cards + Netbanking + Wallets) as the sole PSP for MVP. Wrap it behind `PaymentProvider` interface so a second PSP can slot in without touching business code.
- **Money lives in a ledger, not on the order row.** Every rupee flows through `ledger_entries` (double-entry: debit + credit, always balanced). Order/wallet balances are derived views over the ledger, never mutated directly.
- **Orders and Bookings are the same table with a `type` discriminator.** Same lifecycle, same payment flow, same refund flow. Vertical-specific fields live in JSONB.
- **Idempotency everywhere.** Every payment intent, refund, and payout carries an `idempotency_key`; the PSP webhook is the source of truth, not the client callback.
- **Server-verified prices.** Client never sends amount; server recomputes from cart + coupon + shipping and creates the intent. Coupon apply is a server function.
- **PII minimization.** No card PAN, no CVV, no UPI PIN ever touches our servers. Tokens only.

## 2. Payment Methods (MVP)

Razorpay Standard Checkout handles all four methods on one screen — we don't build per-method UI:
- UPI (Intent + Collect + QR) — primary rail; ~70% of Tier-2 volume expected.
- Credit / Debit Card — tokenized via Razorpay's TokenHQ (RBI-mandated); no PAN on our servers.
- Net Banking — 50+ banks via Razorpay.
- Wallets — Paytm/PhonePe/Amazon Pay via Razorpay (external wallets, distinct from our internal wallet).
- **Cash on Delivery (P2):** flag on order, no payment intent, settlement recorded manually on delivery. Requires delivery integration → deferred.

## 3. Orders & Bookings — Unified Model

Single `orders` table with `type ∈ {product, quick_commerce, restaurant, service_booking, property_visit, event_ticket, rental}`. Vertical facets in `order_attributes` JSONB (table booking time, delivery slot, visit datetime, event seat).

### Lifecycle (state machine, one for all types)

```
draft → pending_payment → paid → confirmed → fulfilled → completed
                    ↘ failed        ↘ cancelled ↘ refunded
                                    ↘ returned → refunded
```

- `draft`: cart snapshot, no payment intent yet.
- `pending_payment`: intent created at PSP.
- `paid`: PSP webhook `payment.captured` received + signature verified.
- `confirmed`: vendor accepted (auto for products, manual for bookings/services).
- `fulfilled`: delivered / service done / visit completed / event attended.
- `completed`: fulfilled + review window closed (T+7). Locks refunds.
- `cancelled` / `returned` / `refunded`: terminal; only ledger entries after.

Cancellation windows (configurable per module in admin Settings):
- Products/Q-Commerce: before `confirmed` = free; after = vendor discretion.
- Restaurant/Property Visit: T-2h cutoff.
- Event tickets: T-24h cutoff, partial refund grid.
- Service bookings: vendor-defined.

### Order surfaces (customer)

- **Place Order**: single-page checkout — Address → Slot/Time (if applicable) → Coupon → Pay. No account required to reach checkout; OTP at pay-click if not signed in.
- **Order Details**: header (status, ETA), timeline, items, price breakdown (subtotal, discount, delivery, tax, total), vendor block with WhatsApp CTA, invoice download.
- **Order Tracking**: status timeline; for Q-Commerce/delivery, live status only (rider tracking = P2).
- **Order History**: filter by status, type, date. Reorder button (P2).
- **Cancel / Return / Refund**: single "Get help" drawer with reason picker → creates `support_ticket` + optional refund request; no separate flows.
- **Invoice**: server-generated PDF (GST-compliant), signed URL, downloadable from order + emailed on `paid`.

### Bookings

Same lifecycle, extra fields in `order_attributes`:
- **Service Booking**: `service_id`, `slot_start`, `slot_end`, `address`.
- **Restaurant Booking**: `party_size`, `slot_start`, special_requests. Usually zero-amount → skips PSP, goes straight to `confirmed`.
- **Property Visit**: `listing_id`, `visit_at`. Zero-amount + lead handoff to vendor.
- **Event Booking**: `event_id`, `ticket_tier`, `qty`, seat map (P2). Paid; QR ticket on `paid`.

Zero-amount bookings still flow through the same state machine — just skip `pending_payment`.

## 4. Wallet (thin, ledger-backed)

Wallet is not a separate service — it is a set of accounts in the same ledger.

Account types per user: `wallet_cash` (refunds, real money, withdrawable = false in MVP), `wallet_cashback` (promotional, expires 90d), `wallet_referral` (referral rewards, min-spend gated). Balance = sum of ledger entries per account.

Essential features only:
- **Cashback**: credited on `completed` per campaign rule (e.g., "5% up to ₹50 on first Q-Commerce order").
- **Referral Rewards**: referrer + referee both credited when referee's first order hits `completed`. Anti-abuse: same device fingerprint / phone dedupe.
- **Refund Balance**: refunds default to original payment method; user can opt "refund to wallet" for instant credit (we hold the float).
- **Wallet History / Transactions**: paginated list of ledger entries filtered to the user's wallet accounts. Filters: type (credit/debit), source (cashback/referral/refund/spend), date.

Wallet apply at checkout: max `min(balance, order_total × 20%)` cap on cashback wallet, no cap on cash wallet. Server-enforced.

**Withdrawal to bank / UPI = P2.** Requires KYC + payout license considerations; not in MVP.

## 5. Coupons

Two coupon owners, one apply flow:
- **Platform coupons** (admin): festival offers, city launch, category-wide. Fields: code, discount (% / flat), max discount, min cart, per-user cap, total cap, city scope, module scope, dates, stackable flag.
- **Business coupons** (vendor): merchant-scoped code in vendor dashboard. Same schema + `merchant_id`.

Apply: single `applyCoupon` server fn validates code against cart, returns discount + reason if rejected. Only one coupon per order in MVP (stacking rules deferred). Applied discount is recorded as a ledger entry (`discount_expense` account) so P&L stays clean.

## 6. Vendor Payments (Payouts)

- **Earnings** = sum of ledger credits to `merchant_receivable` account.
- **Commission**: taken as a ledger split on `paid`. Default 8% (configurable per module + per merchant in admin). Recorded as debit to `merchant_receivable`, credit to `platform_revenue`.
- **Settlement**: T+2 weekly batch by default (per-merchant configurable). Cron server route `/api/public/cron/settlements` (bearer-guarded) creates a Razorpay Route/Payout transfer per eligible merchant, records ledger entries, marks orders `settled`.
- **Transaction History (vendor)**: filtered ledger view — earnings, commission, refunds, adjustments, payouts.
- **Minimum payout**: ₹500. Below threshold rolls to next cycle.
- **Payout on hold**: KYC incomplete, active dispute, or fraud flag.

## 7. Customer Payment Surfaces

- **Payment History**: unified list of paid orders + wallet credits/debits.
- **Saved Payment Methods**: card tokens via Razorpay TokenHQ; UPI VPAs opt-in save. Never store PAN or CVV. Delete = revoke token.
- **Download Invoice**: same signed-URL PDF as order screen.

## 8. Admin Surfaces (extends Admin Dashboard blueprint)

- **Payment Monitoring**: live table of last 24h intents, filters (status, method, gateway, city). Failure-rate widget with alert threshold.
- **Refund Management**: queue with SLA + reason category (vendor-fault / customer-fault / platform-fault) driving who eats the cost. One-click refund via PSP (partial supported). Auto-notify customer via WhatsApp on complete.
- **Settlement Management**: upcoming payouts (dry-run), executed payouts, failures with retry. Manual hold/release. Ledger explorer with entry search.
- **Commission Settings**: per-module default + per-merchant override + campaign windows (e.g., "0% commission for new restaurants for 60 days").
- **Reconciliation view**: PSP settlements vs internal ledger; mismatched entries flagged red.

## 9. Data Model (thin, ledger-first)

Tables (public schema, RLS + `GRANT`s):
- `orders` — one row per order/booking, cart snapshot + `type` + `order_attributes` JSONB.
- `order_items` — line items (products/tickets/services).
- `payment_intents` — one per PSP attempt; `provider`, `provider_ref`, `status`, `idempotency_key`, raw response.
- `refund_requests` → `refunds` — request + PSP execution.
- `ledger_accounts` — enum (user_wallet_cash, user_wallet_cashback, user_wallet_referral, merchant_receivable, platform_revenue, platform_discount_expense, psp_clearing, gst_payable, refund_payable).
- `ledger_entries` — `id, account_id, order_id?, refund_id?, payout_id?, amount, direction (dr/cr), currency, created_at`. **Immutable**: no UPDATE, no DELETE — only INSERT. Reversals = new opposite entry.
- `coupons` + `coupon_redemptions` — apply audit + per-user cap enforcement.
- `payouts` — vendor settlement batches; PSP transfer ref.
- `saved_payment_methods` — PSP token refs only.
- `webhook_events` — raw PSP payloads, dedup by `event_id`; ledger writes idempotent on this.
- Reuses `admin_audit_log` from Admin blueprint for every manual money action.

Balances are views:
- `v_user_wallet_balance` = sum of entries per user × account.
- `v_merchant_balance_due` = merchant_receivable sum − payouts sum.
- `v_platform_pnl` = platform_revenue − platform_discount_expense − refund losses.

## 10. Security

- **PCI scope zero.** All card data via Razorpay Checkout iframe; we never see PAN/CVV. RBI TokenHQ for saved cards.
- **Webhook verification.** HMAC-SHA256 signature check on Razorpay webhook, timing-safe compare, replay window ≤ 5 min. `webhook_events.event_id` unique to dedupe.
- **Signature-verified refunds and payouts.** Every PSP call carries `idempotency_key`; every callback verified before ledger write.
- **Server-side amount enforcement.** Client never dictates price, discount, or refund amount. Server recomputes.
- **Fraud prevention (MVP heuristics, not ML):**
  - Velocity: max 5 orders / hour / user, max 3 failed payments / hour / device.
  - New-account gates: first order ≤ ₹2,000 unless phone+email verified.
  - Coupon abuse: per-user cap + phone/device dedupe on referral credit.
  - Amount anomaly: order > ₹10k → soft review flag on admin queue.
  - Risk flag on `orders.risk_score`, cheap rules-based, room for ML in P2.
- **RLS everywhere:** users see only their own orders/intents/ledger rows; vendors see only their own via `merchant_members`; admins gated by `has_role('platform_admin')` + city scope.
- **Rate limits:** payment intent create ≤ 10/min/user, refund request ≤ 3/day/user, coupon apply ≤ 20/min/user.
- **Audit logs:** every write (refund issued, commission change, payout retry, manual ledger adjustment) → `admin_audit_log` with actor, before/after, reason.
- **Secrets:** `RAZORPAY_KEY_ID` (client-safe), `RAZORPAY_KEY_SECRET` (server), `RAZORPAY_WEBHOOK_SECRET` (server). Rotatable.

## 11. Server Functions & Routes (naming)

Server functions (`createServerFn`, authenticated):
- `createOrder.orders.functions.ts` — validates cart, creates order + `pending_payment`, returns Razorpay order id.
- `applyCoupon.coupons.functions.ts`
- `requestRefund.refunds.functions.ts`
- `applyWallet.wallet.functions.ts`
- `listMyOrders`, `getOrder`, `getInvoiceUrl`, `listWalletHistory`.

Server routes (`/api/public/*`, signature-verified):
- `POST /api/public/webhooks/razorpay` — sole source of truth for payment status changes.
- `POST /api/public/cron/settlements` — bearer-guarded weekly payout batch.
- `POST /api/public/cron/expire-cashback` — nightly expiry sweep.

Admin server functions live under `admin.*` namespace, all re-check `has_role('platform_admin')` + city scope.

## 12. MVP Cut-Line

**Ship P0:**
- Razorpay Checkout (UPI + Card + Netbanking + Wallet).
- Unified `orders` + lifecycle + webhook + ledger.
- Coupons (platform + business), single-coupon apply.
- Wallet: cashback + refund balance + referral. Wallet apply at checkout.
- Invoices (GST PDF), Payment History, Order History, Get-help drawer.
- Vendor earnings view + T+2 weekly settlement + fixed commission %.
- Admin: payment monitoring, refund queue, settlement runner, commission settings, ledger explorer.
- Fraud v0: rate limits + velocity + amount anomaly flag.
- Full webhook signature verification, immutable ledger, RLS on every table.

**Defer to P1/P2:**
- COD, wallet withdrawal, saved-UPI collect flow.
- Rider tracking, live delivery ETA, tips.
- Split payments (multi-vendor cart), partial payments, EMI.
- ML fraud scoring, chargeback automation.
- Multi-currency (multi-city expansion is still INR-only).
- Loyalty tiers, referral leaderboards, gift cards.

## 13. Pre-Build Checklist

- [ ] `ledger_entries` migration lands FIRST; INSERT-only trigger + balance-check trigger (sum of entries per txn = 0).
- [ ] `webhook_events` unique index on `event_id`; every ledger write keyed off it for idempotency.
- [ ] `RAZORPAY_KEY_SECRET` + `RAZORPAY_WEBHOOK_SECRET` set via `add_secret` before any payment code ships.
- [ ] Razorpay webhook endpoint deployed and its URL registered in Razorpay dashboard before enabling live keys.
- [ ] All money-moving server fns carry `idempotency_key`; retry-safe.
- [ ] Server recomputes price on `createOrder`; client-supplied amounts rejected.
- [ ] Per-module cancellation/refund windows configurable in admin `Settings → Payments`.
- [ ] Vendor payout gated on KYC-complete flag.
- [ ] Fraud rate-limits wired into `createOrder`, `requestRefund`, `applyCoupon`.
- [ ] Every admin money action writes to `admin_audit_log`.
- [ ] RLS verified: user cannot read other users' orders/intents/ledger; vendor scoped by `merchant_members`.
- [ ] Reconciliation report (PSP payout vs ledger) runnable on demand from Admin.

---

# Notification & Communication Architecture (Lightweight)

Goal: one notification spine that fans out any event to the right channels (In-App, Push, Email, SMS, WhatsApp) with per-user preferences, retries, and audit — no per-feature bespoke send code. Optimized for Tier-2 India where WhatsApp is the default rail and SMS is fallback.

## 1. Principles

- **Event-in, channel-out.** Feature code emits a semantic event (`order.paid`, `listing.approved`) — never picks a channel or writes copy. The notification service resolves recipient + preferences + template + channel priority.
- **Single template registry.** One template per event × channel, versioned. No inline strings scattered in server functions.
- **Preferences are enforced at fan-out, not at call-site.** Feature code cannot bypass a user opt-out.
- **WhatsApp-first, SMS fallback, Email for records.** Push is progressive-enhancement (P2). In-app is always on.
- **Idempotent.** Every send carries `event_id + channel + recipient` unique key — retries never double-send.
- **Transactional vs Marketing separated.** Marketing consent is a distinct flag; DND (21:00–08:00 IST) applies to marketing only.

## 2. Channels & Vendors (MVP)

| Channel   | Provider (MVP)                  | Use for                                    | Cost note                     |
| --------- | ------------------------------- | ------------------------------------------ | ----------------------------- |
| In-App    | Own `notifications` table + realtime (Supabase) | Everything — always on            | Free                          |
| WhatsApp  | MSG91 / Gupshup (BSP)           | Order/booking/lead alerts, OTP fallback    | ~₹0.35/utility, ~₹0.80/marketing |
| SMS       | MSG91 (India DLT-registered)    | OTP primary, WhatsApp fallback             | ~₹0.15                        |
| Email     | Lovable Emails (managed)        | Receipts, invoices, weekly digests         | Included                      |
| Push      | FCM (web + Android), APNs later | Re-engagement, price drop, order updates   | Free                          |

Wrap each behind a `ChannelProvider` interface so MSG91 → Gupshup swap is a config change.

## 3. Event Taxonomy

Every notification starts as a typed event. Namespaced: `<domain>.<verb>`.

- **Auth**: `auth.otp_requested`, `auth.login_alert`, `auth.password_reset`
- **Orders**: `order.paid`, `order.confirmed`, `order.out_for_delivery`, `order.delivered`, `order.cancelled`, `order.refunded`
- **Bookings**: `booking.created`, `booking.confirmed`, `booking.reminder_24h`, `booking.reminder_2h`
- **Payments**: `payment.success`, `payment.failed`, `refund.initiated`, `refund.completed`
- **Vendor**: `vendor.new_order`, `vendor.new_booking`, `vendor.new_lead`, `vendor.new_review`, `vendor.low_stock`, `vendor.payout_sent`, `vendor.listing_approved`, `vendor.listing_rejected`
- **Admin**: `admin.new_vendor_signup`, `admin.approval_pending_24h`, `admin.report_filed`, `admin.payment_failed_spike`, `admin.refund_requested`, `admin.system_alert`
- **Marketing** (opt-in only): `mkt.price_drop`, `mkt.new_offer`, `mkt.review_request`, `mkt.reactivation`

Event schema: `{ event_id, type, actor_id?, subject_ref, payload, city_id, created_at }`.

## 4. Routing Rules

Each event type has a `routing_config` row (seeded, admin-editable):

```
event_type → {
  channels: [in_app, whatsapp, email],   // ordered priority
  fallback: { whatsapp → sms },          // if primary fails/opted-out
  category: transactional | marketing,   // gates DND + consent
  template_key: order.paid.v1,
  audience_resolver: order_customer      // fn → recipient user_id
}
```

Router pipeline per event:
1. Resolve audience → user_ids.
2. Load `notification_preferences` per user.
3. Filter channels by category (transactional bypasses opt-out for auth/order/refund; marketing respects it).
4. Apply DND for marketing (queue for 08:00 IST).
5. Render template per channel with payload.
6. Enqueue send jobs, one per (user, channel).

## 5. Template Registry

- **In-App**: `{ icon, title, body, cta_label, cta_url, badge_color }` — rendered by React component.
- **WhatsApp**: pre-approved BSP template ID + variables. Utility category for transactional; Marketing category for promos (needs 24h session or opted-in template).
- **SMS**: DLT-registered template ID (India regulatory requirement) + variables. Max 160 chars.
- **Email**: React Email component in `src/lib/email-templates/` per Lovable Emails guide.
- **Push**: `{ title, body, icon, deep_link, tag }`.

Versioning: `order.paid.v1`, `order.paid.v2`. Old versions kept for audit; new sends use latest.

## 6. Data Model

- `notification_events` — raw event log (append-only, source of truth).
- `notifications` — per-user in-app notifications: `id, user_id, type, title, body, cta_url, read_at, deleted_at, created_at`. Indexed on `(user_id, created_at DESC)`, partial index on `read_at IS NULL`.
- `notification_deliveries` — one row per (event, user, channel): `status ∈ {queued, sent, delivered, failed, skipped_preference, skipped_dnd, suppressed}`, `provider_ref`, `error`, `attempts`, `idempotency_key`.
- `notification_preferences` — one row per user: booleans per channel × category (transactional/marketing), quiet hours override, language.
- `push_tokens` — FCM/APNs tokens per user × device.
- `whatsapp_optins` — timestamped consent, source, template acceptance status.

RLS: users see only their own `notifications` + `preferences` + `push_tokens`; vendors see their own via `merchant_members`; admins gated by `has_role('platform_admin')`.

## 7. Fan-out Service

Single server function `emitEvent({ type, payload })` — called from every feature. Runs synchronously for in-app write (so the UI updates instantly), enqueues external channels for async delivery.

External delivery: a server route `/api/public/cron/notification-worker` (bearer-guarded, runs every 1 min via pg_cron) drains `notification_deliveries` in `queued` state, calls the channel provider, updates status. Retries with exponential backoff (1m, 5m, 30m); max 3 attempts, then `failed`.

Provider webhooks (`/api/public/webhooks/msg91`, `/api/public/webhooks/gupshup`, Lovable Emails events at `/lovable/email/events`) update `delivery_status` → `delivered/bounced/read`. Signature verification mandatory.

## 8. Notification Center (Customer + Vendor)

Same UI component, different `audience` filter.

- **List**: infinite scroll, grouped by day. Unread has ember-orange left border + dot.
- **Filters**: All / Unread / Orders / Offers / System (chips).
- **Actions per row**: tap → deep link (via `cta_url`), swipe-left to delete, long-press to mark read/unread.
- **Bulk**: "Mark all read" button in header. Delete is soft (`deleted_at`).
- **Search**: full-text on `title + body` (Postgres FTS on `notifications`).
- **Realtime**: Supabase realtime subscription on `notifications` where `user_id = auth.uid()` — new rows push into the list without refresh.
- **Badge**: unread count on bottom-nav bell icon, driven by the same realtime channel.

History retention: 90 days for customers, 180 days for vendors, indefinite for admins (audit).

## 9. User Preferences Screen

Single screen under Profile → Notifications:
- Toggle per channel: Push, Email, SMS, WhatsApp.
- Toggle per category: Order updates, Booking reminders, Offers & promotions, Price drops, Weekly digest.
- Language: Hindi / English (drives template variant).
- Quiet hours override (marketing only).

Copy: "You'll always receive critical updates (OTP, payment, refund) even if channel is off." — legal + trust anchor.

Unsubscribe:
- Email: Lovable-hosted unsubscribe link (do NOT build our own).
- WhatsApp: STOP keyword → BSP marks opt-out → we mirror into `notification_preferences.whatsapp_marketing = false`.
- SMS: STOP keyword handled by DLT operator.

## 10. Vendor Notifications

Same event bus, different audience. Key vendor events default to WhatsApp + In-App (staff members respect `merchant_members` fan-out — e.g., "New order" goes to Owner + all Staff with `role ∈ {owner, manager, front_desk}`).

Low-stock alert: batched daily 09:00 IST digest (not real-time) to avoid alert fatigue.

Payout / listing approval / rejection: Email (record) + WhatsApp (immediate).

## 11. Admin Notifications

- In-App admin bell + optional WhatsApp group webhook (single Gupshup group per city).
- Rate-limited: no more than 1 alert per (event_type × 5 min) via dedupe key.
- `admin.system_alert` (payment provider down, webhook backlog > 1000) → immediate WhatsApp + Email to on-call.

## 12. Rate Limits & Anti-Spam

- Per-user, per-category: max 10 marketing sends / day; transactional uncapped.
- Per-event dedupe: `(event_type, subject_ref, user_id, channel)` unique within 5 min → dropped as duplicate.
- Global provider cap: soft-throttle at 80% of MSG91 hourly allowance; queue overflow.
- Suppression list (bounces, complaints, STOP): mirrored from providers into `notification_deliveries` as `suppressed`.

## 13. Future Ready (P2/P3)

- **Scheduled Notifications**: `scheduled_at` column on `notification_deliveries` — worker respects it. Enables booking reminders (already MVP) and campaign scheduling.
- **Broadcast**: admin UI creates one `notification_event` with `audience_resolver: segment_query` → fan-out job chunks recipients (10k/batch).
- **Automated Campaigns**: trigger definitions ("user abandoned cart 4h ago", "no order in 30 days") stored as SQL predicates + cron; reuse the same event bus.
- **AI Suggestions**: server fn `suggestCampaign` uses Lovable AI Gateway to draft copy from event context; admin approves before send. Behind feature flag.
- **Segmentation engine**: materialized view of user cohorts; broadcast picks a segment.
- **Push (FCM)**: `push_tokens` + service worker; feature flag `push_enabled`.

## 14. MVP Cut-Line

**Ship P0:**
- In-App notifications table + realtime + bell + Notification Center (customer + vendor)
- WhatsApp (MSG91) for transactional templates: OTP, order.paid, order.confirmed, booking.confirmed, refund.completed, vendor.new_order, vendor.new_lead, vendor.listing_approved/rejected
- SMS fallback for OTP only
- Email for invoices + weekly vendor digest via Lovable Emails
- `notification_preferences` screen (toggle per channel, transactional cannot be disabled)
- `emitEvent` server fn + template registry + delivery worker cron + retry
- Provider webhooks for delivery status
- Admin bell + WhatsApp on-call alerts
- Dedupe + rate limits

**Defer to P1/P2:** Push (FCM), broadcast/campaign UI, segmentation, AI copy suggestions, in-app rich media, Hindi template variants (add after MVP data confirms need), read receipts on WhatsApp templates dashboard.

## 15. Pre-Build Checklist

- [ ] MSG91 (or Gupshup) BSP account provisioned; utility templates submitted for Meta approval BEFORE build (48h lead time).
- [ ] DLT registration for SMS templates completed (India regulatory, ~7 days).
- [ ] `emitEvent` is the ONLY way feature code triggers a notification — grep gate in CI.
- [ ] `notification_deliveries` unique index on `(event_id, user_id, channel)` for idempotency.
- [ ] Provider webhooks (`/api/public/webhooks/msg91`, `/gupshup`) with HMAC signature verification.
- [ ] `notification_preferences` row auto-created on user signup with sensible defaults (all transactional ON, marketing OFF).
- [ ] Realtime subscription on `notifications` scoped by RLS to `auth.uid()`.
- [ ] Cron job registered: notification worker every 1 min, retry sweep every 5 min.
- [ ] Rate-limit + dedupe applied at `emitEvent` entry.
- [ ] Admin route to inspect deliveries + resend + suppress recipient.
- [ ] Legal: T&Cs updated for WhatsApp opt-in; DPDP-compliant preference log.
