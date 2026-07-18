
# Raipur Deal — Implementation Blueprint

> Planning only. No code, no tables, no components will be created until you approve a phase.
> Current project state: fresh TanStack Start template (only the placeholder `src/routes/index.tsx`). Nothing to reuse yet — everything below is greenfield, and the plan is written so we never duplicate what Phase 1 creates.

---

## 1. Product Vision

**Raipur Deal** is the single app a Raipur resident opens to *discover, transact with, and trust* every local business in their city — from a chai stall's ₹20 offer to a 3BHK rental in Shankar Nagar.

- **Wedge (Year 1):** the most trusted **local deals + business directory** for Raipur, with quick-commerce and services layered on top of the same merchant graph.
- **Moat:** a verified **city-wide merchant identity** (one Raipur Deal profile powers deals, listings, bookings, jobs, and reviews) + hyperlocal SEO dominance for "in Raipur" queries.
- **North-star metric:** *Weekly Active Redeemers* (users who claimed a deal, booked a service, or completed a q-commerce order in the last 7 days).
- **Scale plan:** city-agnostic architecture from day one — every entity is scoped by `city_id`. New city = new row + local ops team, not a new codebase.

---

## 2. User Journey (Consumer)

1. **Land** — SEO/AI-search entry ("best salons in Civil Lines Raipur") → city-scoped landing page.
2. **Locate** — auto-detect Raipur + locality; pick from Civil Lines / Shankar Nagar / Telibandha / Pandri / VIP Road / Kabir Nagar.
3. **Discover** — home surfaces: trending deals, nearby, category rails, editor's picks, neighborhood picks.
4. **Decide** — deal/listing detail with photos, verified badge, real reviews, map, T&Cs, similar options.
5. **Act** — one of: *Claim coupon* → QR/code at merchant; *Book service* → slot + address; *Order q-commerce* → cart + delivery; *Contact seller* → chat/call for classifieds/property/jobs; *RSVP event*.
6. **Return** — saved list, order history, redemption history, review prompt post-visit, personalized rail.

---

## 3. Vendor Journey

1. **Signup** — phone OTP + business email; single onboarding regardless of vertical.
2. **KYC & verify** — GSTIN/PAN/Aadhaar (optional tiers); manual + automated checks; "Verified" badge unlocks visibility.
3. **Business profile** — one canonical profile (name, address, hours, photos, categories) reused across every vertical.
4. **Publish** — pick verticals they participate in: post a *deal*, list a *product* (q-commerce), a *service* with slots, a *classified*, a *property*, a *job opening*, an *event*.
5. **Operate** — vendor dashboard: orders, bookings, redemptions, leads, messages, reviews, analytics, payouts.
6. **Grow** — self-serve promotions (boost, featured, top-of-category), subscription tiers.

---

## 4. Admin Journey

- **City ops console:** approve merchants, moderate listings, resolve disputes, manage categories, curate homepage, manage neighborhoods, run city-level campaigns.
- **Content ops:** blog CMS, editor's picks, banners.
- **Finance ops:** payouts, commissions, refunds, invoices.
- **Growth ops:** referral programs, push/email campaigns, feature flags per city.
- **Trust & safety:** report queue, shadow-ban, KYC re-review.

---

## 5. Complete Feature List (all verticals, all phases)

**Cross-cutting:** auth (email + Google + phone OTP), city + locality selector, universal search (typeahead + filters + geo), reviews/ratings, saves/wishlists, sharing, notifications (in-app + email + push + WhatsApp), referrals, help center, multi-language (EN/HI later).

**Vertical modules:**

| Module | Core features |
|---|---|
| Offers/Deals | Coupons, flat/%/BOGO, redemption codes/QR, expiry, T&Cs, claim limits |
| Business Directory | Verified profiles, hours, gallery, menu/services, map, click-to-call |
| Quick Commerce | Catalog, cart, checkout, delivery slots, live order tracking |
| Services | Service catalog, slot booking, at-home vs at-shop, provider assignment |
| Buy & Sell (OLX) | Free listings, photos, chat, safety tips, boost |
| Property | Rent/Sale, filters (BHK, budget, furnishing), map view, agent/owner tag |
| Rentals | Short-term (bikes, cameras, PGs) with availability calendar + deposit |
| Restaurants | Menu, price-for-two, cuisines, reservations, delivery link-out or native |
| Jobs | Full/part-time, walk-in, apply with resume, employer dashboard |
| Events | Free/paid, ticketing (later), RSVP, calendar sync |
| Blog | Editorial city guide, SEO/AEO powerhouse |

---

## 6. MVP vs Future

**MVP (Phase 1, ~4–6 weeks build):** Offers + Business Directory + Restaurants + Blog + Auth + Reviews + Saves + City/locality + Vendor self-serve for deals & profile + minimal admin.

**Phase 2:** Services (bookings), Jobs, Events.
**Phase 3:** Buy & Sell + Property + Rentals + in-app chat.
**Phase 4:** Quick Commerce (logistics-heavy — needs delivery ops).
**Phase 5:** Payments/subscriptions, ads, promoted listings, referrals, WhatsApp bot, HI localization.
**Phase 6:** Multi-city rollout (Bilaspur, Bhilai, Durg).

---

## 7. Information Architecture

```text
Raipur Deal
├── Home (personalized city feed)
├── Categories
│   ├── Food & Drink → Restaurants, Cafes, Bakeries
│   ├── Wellness → Salon, Spa, Clinic
│   ├── Fitness → Gyms, Yoga, Sports
│   ├── Shopping → Retail, Grocery, Fashion
│   ├── Services → Home, Repair, Professional
│   ├── Real Estate → Buy, Rent, PG
│   ├── Automobile → Cars, Bikes, Rentals
│   ├── Jobs
│   └── Events
├── Neighborhoods (Civil Lines, Shankar Nagar, Telibandha, Pandri, VIP Road, Kabir Nagar, …)
├── Business profile  (canonical merchant page → deals, menu, services, reviews)
├── Deal detail
├── Listing detail (per vertical, sharing shell components)
├── For Business (marketing + login)
├── Blog (city guide)
└── Account (saves, orders, redemptions, profile)
```

**URL model (SEO-critical):**
- `/` — Raipur home (later `/city/:city` for multi-city, with `/` redirecting to detected city).
- `/c/:category` and `/c/:category/:subcategory`
- `/n/:neighborhood`
- `/b/:business-slug` — canonical merchant page
- `/deals`, `/deals/:slug`
- `/restaurants`, `/restaurants/:slug` (reuses `/b/:slug` under the hood)
- `/services`, `/jobs`, `/events`, `/properties`, `/classifieds`, `/rentals`
- `/blog`, `/blog/:slug`
- `/for-business`, `/vendor/*` (dashboard), `/admin/*`

---

## 8. Navigation Structure

**Mobile (primary surface):** sticky bottom nav — *Home · Explore · Saved · Orders · Me*. Sticky top: location pill + search. Category chips under search on Home.

**Desktop:** top nav — Logo · Location · Search · Explore ▾ · For Business · Login. Footer with SEO link farm (categories × neighborhoods).

**Explore mega-menu** = single source of truth for vertical entry — used by both mobile drawer and desktop mega-menu (one component, two layouts).

---

## 9. Database Planning (high level, no tables created yet)

Design principles: every business entity carries `city_id`; every user-owned entity carries `owner_id`; every vertical row references one `business_id` when it belongs to a merchant. Roles live in a separate `user_roles` table (never on `profiles`), read via a `has_role()` SECURITY DEFINER function — required to avoid RLS recursion and privilege escalation.

**Entity groups:**

- **Identity:** `profiles`, `user_roles` (enum: consumer, vendor, city_admin, super_admin), `vendor_kyc`.
- **Geo:** `cities`, `neighborhoods`, `pincodes`.
- **Taxonomy:** `categories` (self-referential tree), `attributes` (per-category, e.g. BHK for property).
- **Merchant graph:** `businesses` (canonical), `business_hours`, `business_media`, `business_categories`.
- **Verticals (one table per, all FK → businesses when applicable):** `deals`, `products` + `product_variants`, `services` + `service_slots`, `classifieds`, `properties`, `rentals` + `rental_availability`, `restaurants_meta` (extends businesses), `jobs`, `events`.
- **Transactions:** `redemptions`, `bookings`, `orders` + `order_items`, `applications` (jobs), `rsvps`, `leads` (classifieds/property inquiries).
- **Social:** `reviews`, `review_media`, `saves`, `follows`.
- **Comms:** `conversations`, `messages`, `notifications`.
- **Growth:** `promotions`, `subscriptions`, `payouts`, `referrals`.
- **CMS:** `blog_posts`, `blog_authors`, `banners`, `homepage_sections`.
- **Ops:** `reports`, `audit_log`, `feature_flags` (scoped by city).

Every table gets explicit GRANTs + RLS from day one (see §15).

---

## 10. Folder Structure

```text
src/
├── routes/                     # TanStack file-based routing
│   ├── __root.tsx
│   ├── index.tsx               # City home
│   ├── c.$category.tsx / c.$category.$subcategory.tsx
│   ├── n.$neighborhood.tsx
│   ├── b.$slug.tsx             # Canonical business page
│   ├── deals.tsx / deals.$slug.tsx
│   ├── restaurants.tsx / restaurants.$slug.tsx
│   ├── services.* / jobs.* / events.* / properties.* / classifieds.* / rentals.*
│   ├── blog.tsx / blog.$slug.tsx
│   ├── for-business.tsx
│   ├── auth.tsx
│   ├── _authenticated/         # Gated subtree (account, orders, saves)
│   ├── _vendor/                # Vendor dashboard subtree
│   ├── _admin/                 # Admin console subtree
│   └── api/public/*            # Webhooks, sitemaps, health
├── modules/                    # Vertical logic, self-contained
│   ├── deals/ (queries, forms, cards, hooks, server fns)
│   ├── directory/ · services/ · jobs/ · events/ · properties/ · classifieds/ · rentals/ · commerce/ · blog/
│   └── merchant/               # Shared business profile
├── components/
│   ├── ui/                     # shadcn primitives (untouched)
│   ├── layout/                 # Header, BottomNav, Footer, Shell
│   ├── shared/                 # ListingCard, PriceTag, RatingPill, LocationPill, SaveButton, ShareSheet, EmptyState, Skeletons
│   ├── forms/                  # Reusable form primitives
│   └── seo/                    # JsonLd, Breadcrumbs, OgImage helpers
├── lib/
│   ├── supabase/               # Generated clients (do not touch)
│   ├── auth/                   # Middleware helpers
│   ├── geo/                    # City/neighborhood detection
│   ├── search/                 # Query builder
│   ├── format/                 # ₹, date, distance
│   └── analytics/
├── hooks/                      # Cross-module hooks only
├── styles.css                  # Tailwind v4 tokens
└── router.tsx, start.ts, server.ts
```

**Reuse rule:** anything used by ≥2 modules moves to `components/shared` or `lib/`. Anything vertical-specific stays inside its `modules/<vertical>/`.

---

## 11. UI Component List (built once, reused everywhere)

**Layout:** `AppShell`, `MobileBottomNav`, `TopBar`, `LocationPill`, `StickySearch`, `CategoryChips`, `Footer`, `Breadcrumbs`.

**Data display:** `ListingCard` (variants: deal/service/property/job/product/classified/event), `MerchantCard`, `ReviewCard`, `RatingPill`, `PriceTag`, `DistanceTag`, `VerifiedBadge`, `EmptyState`, `Skeleton*`.

**Interaction:** `SaveButton`, `ShareSheet`, `FilterSheet` (bottom-sheet on mobile, sidebar on desktop), `SortChips`, `SlotPicker`, `QuantityStepper`, `ImageGallery`, `MapPreview`, `ContactActions` (call/chat/whatsapp).

**Forms:** `PhoneOtpInput`, `AddressPicker`, `MediaUploader`, `CategoryPicker`, `PriceInput`.

**Feedback:** `Toast`, `ConfirmDialog`, `StickyCTA`.

**SEO:** `JsonLdLocalBusiness`, `JsonLdOffer`, `JsonLdEvent`, `JsonLdJobPosting`, `JsonLdProduct`, `JsonLdArticle`, `JsonLdBreadcrumb`.

Every card in every vertical extends a single `ListingCard` base — no duplicate card components per vertical.

---

## 12. Page List (Phase 1 marked ★)

Public: Home★, Category★, Subcategory★, Neighborhood★, Business★, Deal detail★, Deals list★, Restaurants list★, Restaurant detail★, Blog list★, Blog post★, For Business★, Auth (login/signup/otp)★, About, Contact, Legal (terms, privacy, refund).

Later verticals: Services list/detail, Service booking, Jobs list/detail, Job apply, Events list/detail, Properties list/detail/inquire, Classifieds list/detail/post, Rentals list/detail/reserve, Commerce category/product/cart/checkout/order-tracking.

Account (auth): Saves★, Orders/Redemptions★, Profile★, Notifications, Referrals.

Vendor: Dashboard, Business profile editor, Deals CRUD, Products/Services/etc CRUD, Bookings/Orders queue, Reviews, Analytics, Payouts, Team.

Admin: Merchant approvals, Listing moderation, Categories, Neighborhoods, Homepage curation, Banners, Blog CMS, Reports queue, Feature flags, Finance.

---

## 13. User Roles & Permissions

Enum `app_role`: `consumer`, `vendor`, `vendor_staff`, `city_moderator`, `city_admin`, `super_admin`.

- **consumer:** browse, save, review, claim, book, order, message.
- **vendor:** manage own `business_id`'s listings + orders + payouts.
- **vendor_staff:** vendor-scoped, no finance.
- **city_moderator:** approve/reject listings in their city.
- **city_admin:** city_moderator + homepage + banners + blog for city.
- **super_admin:** everything, cross-city.

All checks go through `has_role(auth.uid(), 'x')` SECURITY DEFINER in RLS. Client-side role reads are for UI only, never for authorization.

---

## 14. API Planning

**Default read path:** TanStack Query + `createServerFn` server functions calling Supabase with the request-scoped authed client. `Route.useLoaderData()` reserved for the rare Query-less route.

**Server function modules** (per vertical, in `modules/<vertical>/*.functions.ts`):
- `list<Entity>` (paginated, filterable, geo-aware)
- `get<Entity>BySlug`
- `create/update/delete<Entity>` (RLS-enforced ownership)
- Domain actions: `claimDeal`, `bookService`, `submitApplication`, `rsvpEvent`, `createLead`, `placeOrder`.

**Server routes (`/api/public/*`):**
- `sitemap.xml`, `sitemap-<vertical>.xml` (chunked), `robots.txt`
- Webhooks: payments (later), WhatsApp
- OG image generation (later)
- Health

**Auth middleware:** every protected server fn uses `requireSupabaseAuth`; vendor/admin fns additionally verify role via `context.supabase` before touching `supabaseAdmin`.

---

## 15. Security Planning

- RLS on every table; `GRANT` block co-located with every `CREATE TABLE`.
- Roles table separated from profiles; SECURITY DEFINER `has_role()`.
- Server-side authoritative validation with Zod on every server fn.
- Rate limiting on write actions (claims, applications, messages) via a `rate_limits` table keyed by user + action.
- KYC data stored in a private schema, never returned to public reads.
- All uploads via Supabase Storage with per-user path policies; virus scan hook later.
- CSP + Referrer-Policy set at edge; auth uses HttpOnly cookies via TanStack SSR.
- HIBP leaked-password check on signup.
- Admin actions written to `audit_log`.
- No secrets in `import.meta.env` — server keys read inside `.handler()` only.

---

## 16. SEO Strategy

- **URLs** are the product (see §7). Every vertical + category + neighborhood combination is a real, prerender-friendly route.
- **Per-route `head()`** with unique title, description, canonical (relative), og:*, twitter:*. Leaf routes only carry `og:image` (root would override).
- **JSON-LD** everywhere: `LocalBusiness` on `/b/:slug`, `Offer` on deals, `Restaurant` on restaurants, `Event`, `JobPosting`, `Product`, `Article`, `BreadcrumbList`.
- **Sitemaps** chunked per vertical, generated at request time from Supabase.
- **Programmatic SEO pages:** `/c/:category/in/:neighborhood` (e.g. "Best Salons in Shankar Nagar Raipur") auto-generated with genuinely useful listings + editorial intro.
- **Internal linking:** every business page links to its category + neighborhood; every category page links to sibling neighborhoods.
- **Core Web Vitals:** image `aspect-*`, `loading="lazy"`, Supabase image transforms, no CLS on cards, LCP is a preloaded hero image.
- **Blog** publishes 2–3 hyperlocal posts/week ("Where to eat under ₹300 in Raipur") — top of funnel.

---

## 17. AI Search Strategy (ChatGPT / Gemini / Google AI Overviews)

- **Answer-first content model:** every listing/detail page opens with a plain-English summary block ("Serene Soul Spa is a 4.9★ Ayurvedic spa in Telibandha offering full-body massages from ₹1,800…") — this is what LLMs quote.
- **Aggressive schema.org** coverage (see §16) — AI Overviews prefer structured data.
- **FAQ blocks** on every commercial page ("What's the average price for a haircut in Raipur?") with `FAQPage` JSON-LD.
- **Neighborhood + category landing pages** answer "best X in Y Raipur" queries verbatim.
- **`llms.txt`** at `/llms.txt` describing the site + preferred crawl paths.
- **Stable content URLs** (never rename slugs; use 301 redirects table if we must).
- **Fresh data signals:** last-updated timestamps rendered on page + in `dateModified` JSON-LD.
- **Editorial voice** in blog + city guides gives LLMs quotable authoritative sentences with the "Raipur Deal" brand attached.

---

## 18. Performance Strategy

- SSR via TanStack Start; loaders prefetch with `queryClient.ensureQueryData`; `useSuspenseQuery` on the client — zero request waterfalls.
- Route-level code splitting is automatic; heavy modules (map, chart, editor) lazy-loaded behind `ClientOnly`.
- Image pipeline: Supabase transforms → AVIF/WebP → responsive `srcset` → `aspect-*` to eliminate CLS.
- Query cache tuned per vertical; stale-while-revalidate for listings, no-cache for cart/orders.
- Edge runtime (Cloudflare Workers) — cold starts negligible; avoid Node-only deps.
- Bundle budget: initial JS < 180 KB gz on Home.
- Skeleton loaders on every list; optimistic UI on saves/claims.

---

## 19. Mobile-First UX Strategy

- Design at 390 px first, scale up.
- Sticky bottom nav (44 px+ targets), sticky search on scroll-up.
- Bottom-sheet filters, not modals.
- Thumb-zone primary CTAs (bottom 25% of viewport).
- Touch targets ≥ 44×44, spacing scale 4 px.
- Offline-friendly skeletons; graceful degradation on 3G.
- Install-as-PWA (Phase 2).

---

## 20. Accessibility Strategy (WCAG 2.2 AA)

- Semantic HTML; one `<main>` per route.
- shadcn/Radix primitives for every popover/dialog/menu — never hand-rolled.
- Icon-only buttons carry `aria-label`.
- Design tokens only — no arbitrary Tailwind color classes — so contrast is auditable centrally.
- Visible focus rings, keyboard flows tested for every transactional path.
- `prefers-reduced-motion` respected.
- Form errors announced via `aria-live`.

---

## 21. Revenue Model

1. **Vendor subscriptions** — Free / Growth / Pro tiers (listing limits, badges, analytics depth).
2. **Promoted listings & boosts** — CPC/CPD auction.
3. **Commission** — per booking (services), per order (q-commerce), per lead (property/classifieds premium).
4. **Featured placements** — homepage banners, category top-slots (city-scoped inventory).
5. **Ticketing fee** on paid events (later).
6. **Sponsored blog content** — clearly labeled.
7. **Data insights** — anonymized city trend reports for enterprise (long-term).

---

## 22. Future Scaling Strategy

- **Multi-city:** `city_id` on every row from day one; city detection at edge; city-scoped feature flags and homepage curation. New city onboarding is an ops playbook, not an engineering project.
- **Multi-language:** copy externalized to `i18n/` from Phase 2; HI-IN launched with Bilaspur/Bhilai rollout.
- **Native apps:** shell around the PWA first; React Native later only if push/notification economics demand it.
- **Search infra:** start with Postgres FTS + trigram; move category/geo search to Meilisearch or Typesense when p95 > 200 ms.
- **Logistics (q-commerce):** integrate 3PL (Shadowfax/Dunzo-style) before building own fleet.
- **Data platform:** event stream → warehouse (later) for cohort + LTV analysis.

---

## 23. Recommended Build Order (Phased Roadmap)

**Phase 0 — Foundations (week 1)**
Enable Lovable Cloud; design system tokens; layout shell (TopBar + BottomNav + Footer); auth (email + Google + phone OTP); roles + RLS scaffolding; city/neighborhood seed data; SEO primitives (`head()` helpers, JSON-LD components, sitemap route); `ListingCard` base + skeletons.

**Phase 1 — MVP: Deals + Directory + Restaurants + Blog (weeks 2–5)**
Merchant graph (`businesses`); Deals + claim flow; Restaurant meta; Category + Neighborhood pages; Business profile page; Reviews + Saves; Vendor onboarding + deal CRUD + minimal analytics; Admin approvals + homepage curation; Blog CMS + 10 seed posts; programmatic SEO pages live.

**Phase 2 — Services + Jobs + Events (weeks 6–9)**
Slot booking engine; Jobs post + apply; Events + RSVP; unified account "Orders/Bookings/Applications" tab.

**Phase 3 — Classifieds + Property + Rentals + Chat (weeks 10–13)**
Free-listing flow; in-app chat (Supabase Realtime); property/rental filters + map view; lead management for vendors.

**Phase 4 — Quick Commerce (weeks 14–18)**
Catalog + variants + cart + checkout + Razorpay; delivery slots + partner integration; live order tracking.

**Phase 5 — Monetization (weeks 19–22)**
Subscription tiers + Stripe/Razorpay billing; promoted listings auction; referral program; WhatsApp notifications; HI localization.

**Phase 6 — Multi-city (week 23+)**
Bilaspur → Bhilai → Durg; city-scoped ops dashboards; regional editorial teams.

---

## Ground rules I'll follow when we build

- Nothing exists in the repo yet, so there is nothing to duplicate — but every subsequent phase will first `rg` the codebase for existing modules, components, and server fns before creating new ones.
- One `ListingCard`, one `FilterSheet`, one `MediaUploader` — variants, not copies.
- One `businesses` table powers every vertical's "merchant" concept; verticals extend, not fork.
- One auth flow, one role system, one geo module.
- Server fns live per-module and never duplicate query logic across the client.

---

**Awaiting your approval to proceed with Phase 0 + Phase 1.** Once you say go, I'll also ask you to pick one of the three design directions I generated earlier (Immersive app shell / Vibrant Hyperlocal / Utility city grid) before building UI.
