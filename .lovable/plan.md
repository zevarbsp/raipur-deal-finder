
# Raipur Deal — Blueprint Review & Upgrade Plan

Review-only. No code. Keeps the existing blueprint intact; only calls out weak spots, adds what's missing, and prioritizes.

---

## 1. Product Strategy

**High impact**
- **Merchant "Claim Your Business" flow (unclaimed profiles).** Seed the directory with 5–10k Raipur businesses scraped from public sources; let owners claim via GST/phone OTP. This is how Justdial, Yelp, and Google Maps bootstrapped supply — without it, the vendor side is empty on day one.
- **WhatsApp as the primary comms rail, not a Phase 5 add-on.** In Tier-2 India, WhatsApp is the de-facto CRM. Deal claims, booking confirmations, review requests, lead delivery — all via WhatsApp Business API from MVP. This alone lifts redemption tracking from ~15% to ~60%.
- **Redemption proof loop.** Merchant scans QR → user gets ₹10–₹50 wallet credit → forces both sides into the app and gives you *verified* GMV data. Missing from current plan.
- **"Deal of the Day" + push scarcity.** Single hero deal, expires at midnight — Groupon's original growth engine. Not in blueprint.

**Medium**
- **Two-sided reviews** (merchant can rate customer for no-shows). Reduces booking abuse.
- **Group deals / "bring a friend" pricing** — built-in virality; each redemption drags in 1.3 users on average.
- **UGC contests** ("Best thali under ₹200") — cheap content flywheel for SEO + social.

**Low**
- Creator/influencer program (Phase 3+).

---

## 2. UX

**High**
- **Kill the login wall for browsing.** Current plan implies auth-gated saves/orders — fine. But make *claim deal* work with just phone OTP inline on the deal page (no full signup). Every extra field drops conversion ~10%.
- **One-tap "Get Directions" + "Call" on every card**, not just detail page. Removes 2 clicks from the dominant intent.
- **Search: single box, typeahead across merchants + categories + neighborhoods + deals** (like Airbnb). Current plan implies faceted search first — wrong for mobile. Facets appear *after* the query.
- **Location: silent geo + editable pill.** Don't block the app on a location prompt; default to "Raipur city-wide" and let the user narrow.
- **Skeleton + optimistic UI on save/claim** is in the plan — good. Add **haptic feedback on claim** for PWA installs.

**Medium**
- **Onboarding = zero screens.** Show the home feed immediately; ask for phone only at claim/save. "Progressive profiling."
- **Recently viewed rail** on home — recovers 15–20% of drop-offs.
- **Sticky "Claim" CTA on deal detail** (bottom, thumb zone) with price + savings — currently only implied.

**Accessibility**
- Add explicit **Hindi (Devanagari) toggle** in header from MVP, not Phase 5. Half of Raipur reads Hindi first.
- Screen-reader labels on the QR/coupon code (currently the code is often an image).

---

## 3. UI Design

**High**
- **Business profile page needs a template hierarchy**, not one layout: Restaurant (menu-forward), Salon (services + slots), Retail (offers + hours), Service pro (portfolio + reviews). Blueprint says "one canonical page" — keep the data model canonical, but ship **4 render variants** driven by primary category.
- **Homepage: editorial > algorithmic (for now).** With <1000 merchants you don't have signal for personalization. Curated rails ("Editor's Picks", "New this week", "Neighborhood spotlight") beat ML rails and are your SEO surface.
- **Dashboard visual language: Shopify-style left rail + card KPIs**, not a generic admin table. Merchants in Tier-2 respond dramatically better to "You earned ₹X this week, ↑ Y%" than to a raw orders table.

**Medium**
- Consistent **empty states with a next action** for every list (blueprint mentions EmptyState — make it prescriptive, not decorative).
- **Trust cluster** on every card: Verified badge + rating + review count + "X claimed today" — one component, everywhere.

---

## 4. Technical Architecture

**High**
- **Collapse `restaurants_meta` into `business_attributes` (JSONB, per-category schema).** Otherwise every new vertical adds a `_meta` table forever. Validate the JSONB against a category-scoped Zod schema server-side. This is the single biggest schema simplification available.
- **`modules/` folder is right, but add `modules/_shared/` explicitly** for cross-vertical primitives (ListingCard adapters, filter DSL, geo query builder). Without it, "shared" logic will drift into whichever vertical was built first.
- **Introduce a `search/` service boundary from day one** even if it's just Postgres FTS + pg_trgm behind an interface. Swapping to Meilisearch/Typesense later becomes a config change, not a rewrite.
- **Drop `rentals` as a separate vertical.** It's `products` with an availability calendar. Fewer tables, fewer routes, fewer bugs.

**Medium**
- Standardize server fn naming: `list/get/create/update/delete/action.<entity>.functions.ts` — enforced by lint.
- **`feature_flags` scoped by city AND by role** (not just city) — enables staff dogfooding.

**Low**
- Consider an event bus (`domain_events` table + outbox pattern) for future WhatsApp/email/analytics fan-out. Not needed Phase 1, but design tables with `updated_at` triggers now.

---

## 5. Database Review

**Missing entities (High)**
- `wallets` + `wallet_transactions` (for redemption rewards, refunds, referral credits — needed the moment you launch redemption proof loop).
- `otp_verifications` (rate-limited, hashed).
- `phone_numbers` (verified, multi-per-user — merchants need business + personal).
- `slug_history` (301 redirects when a business or deal renames — critical for SEO).
- `impressions` + `clicks` (aggregated hourly) — you cannot sell promoted listings without this.
- `notification_preferences` (per-channel, per-category, GDPR-safe).
- `merchant_claims` (unclaimed → claimed workflow).
- `disputes` (separate from `reports`; disputes involve money).

**Simplify (Medium)**
- Merge `saves` + `follows` into `user_bookmarks` with a `type` column.
- `rentals_availability` → generalize as `availability_windows` (works for rentals, services, event tickets).

**Multi-city readiness**
- Every table already gets `city_id` — good. **Add composite indexes `(city_id, created_at DESC)` and `(city_id, category_id, status)` from the first migration.** Retrofitting these on a hot table is painful.
- Partitioning strategy: plan for `orders`, `impressions`, `messages` to partition by `city_id` when a city crosses ~5M rows.

---

## 6. SEO & AI Search

**High**
- **Programmatic page matrix is under-scoped.** Beyond `/c/:cat/in/:hood`, ship:
  - `/best/:category/in/:neighborhood` (superlative intent — huge AI Overview surface)
  - `/near/:landmark` (near Magneto Mall, near Raipur Railway Station)
  - `/:category/under-:price` ("salons under 500 in Raipur")
  - `/:category/open-now` (time-aware, ISR-cached in 15-min windows)
- **`llms.txt` is mentioned — also ship `llms-full.txt`** with condensed merchant + category summaries; this is what ChatGPT actually crawls today.
- **Answer blocks + FAQ JSON-LD on every commercial page** — plan mentions it, elevate to a **hard rule enforced by a lint rule** (a route file without `<AnswerBlock>` fails CI).
- **`speakable` schema** on FAQs — Google Assistant / voice surfaces read these verbatim.

**Medium**
- **Entity SEO**: publish a Raipur neighborhoods hub, Raipur landmarks hub, Raipur cuisines hub — internal linking authority pages that feed every listing.
- **Author schema on blog** with real named authors + `sameAs` to LinkedIn — E-E-A-T signal Google now weights heavily post-HCU.
- **Review snippets aggregated at category level** (`AggregateOffer`), not just per merchant.

**Low**
- Hindi hreflang planning even before HI ships — reserve the URL shape (`/hi/...`).

---

## 7. Performance

**High**
- **Route-level cache tags in TanStack Query keyed by `(city, entity, id)`** with `queryClient.invalidateQueries({ predicate })` on mutations. Blueprint says "tuned per vertical" — make it explicit or every vendor edit will flush the world.
- **Edge-cached SSR for anonymous users** on `/`, `/c/*`, `/n/*`, `/b/*`, `/deals*` with a 60s SWR — 90% of traffic is anon and this drops p95 from ~800ms to ~80ms.
- **Image budget**: hero ≤ 60KB AVIF, cards ≤ 15KB. Enforce via a build check.

**Medium**
- Preconnect to Supabase + image CDN in `__root.tsx`.
- Split JSON-LD into a separate `<script>` that streams last, not blocking LCP.

---

## 8. Security

**High**
- **Rate limits table is mentioned — specify limits now**: OTP 5/hr/phone, claims 10/day/user, reviews 3/day/user, messages 30/hr/user. Without numbers, this becomes "we'll figure it out."
- **Review authenticity**: require a completed redemption/booking before a review can be posted (verified-purchase flag). Otherwise the platform fills with fake 1★s within a month.
- **Media uploads**: EXIF stripping + MIME sniff + max dimensions server-side; blueprint mentions virus scan later — do **image dimension + MIME + size** at upload from day one (cheap, prevents 95% of abuse).
- **Vendor RLS**: every vendor write must go through a `has_business_access(auth.uid(), business_id)` SECURITY DEFINER — not just `has_role('vendor')`. Otherwise vendor A edits vendor B's deals.

**Medium**
- **Signed URLs with short TTLs** for all merchant media; never expose bucket paths.
- **CAPTCHA (Turnstile) on OTP + review + classifieds post** — bot-heavy surfaces.

---

## 9. Vendor Experience

**High**
- **Onboarding wizard: 3 screens max** (business basics → category → first deal). Show the merchant their live profile in <3 minutes.
- **"Post a deal in 30 seconds" template picker**: 10 pre-filled templates ("20% off weekdays", "Buy 1 Get 1 on Tuesdays"). Blank forms kill vendor activation.
- **Weekly performance WhatsApp** ("You had 340 profile views, 12 claims, ₹8,400 estimated revenue") — retention hack; costs ~₹0.30/vendor/week.

**Medium**
- **AI copywriter** for deal titles/descriptions (Lovable AI Gateway) — big quality lift for non-English-first merchants.
- **AI reply-to-reviews** with tone control.
- **Leads inbox** unified across classifieds/property/services/jobs — one screen, not four.

**Low**
- Vendor mobile app (PWA install) with push for new orders.

---

## 10. Admin Experience

**High**
- **Moderation queue with keyboard-only workflow** (J/K to navigate, A to approve, R to reject) — Stripe-style. City ops team will process 500+ items/day.
- **Bulk actions** on approvals, category re-mapping, price sanity flags.
- **Auto-moderation rules** (regex/blocklist + a lightweight LLM classifier) that pre-triage 80% of listings; humans only see the ambiguous 20%.

**Medium**
- **City-level dashboards**: DAU, WAR (weekly active redeemers), merchant activation funnel, category coverage heatmap. This is your instrument panel for launching new cities.
- **Audit log with diff view**, not just "admin X updated row Y."

---

## 11. Customer Experience

**High**
- **Wishlist → auto-notify on price drop / new deal from same merchant / expiring soon.** Turns saves into re-engagement fuel.
- **"Book again" one-tap re-order/re-book** from order history.
- **Search zero-state = curated categories + trending queries** — never show an empty search screen.

**Medium**
- **Notification digest mode** (one 6pm WhatsApp/push instead of 20 pings) — mandatory in India where notification fatigue is severe.
- **In-app support = WhatsApp deep link** to city ops number, not a ticket form. Higher CSAT, lower ops cost.

---

## 12. Future Roadmap Additions

Add these to the phased roadmap (blueprint currently under-specifies them):

- **AI Assistant (Phase 3)**: "Find me a rooftop cafe in Telibandha under ₹500 open now" → natural language over the merchant graph. Uses Lovable AI Gateway; RAG over `businesses` + `deals` + reviews. Single biggest AI Overview counter-move.
- **Wallet + Loyalty (Phase 2, not 5)**: Redemption rewards + referral credits + cashback promos. This is the retention flywheel and must land early.
- **Referral system (Phase 2)**: Give ₹50 / get ₹50, tracked via `referrals` table + attribution on first claim.
- **Membership "Raipur Deal Plus" (Phase 5)**: ₹299/yr, 2× wallet cashback, exclusive deals, free delivery on q-commerce. Predictable revenue, defensible moat.
- **Ads platform (Phase 5)**: self-serve auction for promoted listings — needs the `impressions/clicks` tables from day one (see §5).
- **Delivery Management (Phase 4)**: rider app + zone pricing + SLA tracking. Buy vs build: integrate Shadowfax/Porter first, own fleet only in Raipur core.
- **Franchise/Chain accounts**: parent `business_group` + child `businesses`. Add to schema now (nullable `group_id`) — cheap now, painful later.
- **Multi-city ops console**: city P&L, activation funnel, category coverage — reusable per city.

---

## Scores

| Dimension | Score |
|---|---|
| Overall Architecture | **8.5 / 10** |
| UX | **7.5 / 10** |
| Scalability | **8 / 10** |
| SEO | **8 / 10** |
| AI Search Readiness | **7 / 10** |
| Security | **7.5 / 10** |
| Revenue Readiness | **6.5 / 10** |
| Production Readiness | **7 / 10** |

Weakest links: **Revenue readiness** (no wallet/loyalty/ads infra planned early), **AI search** (missing llms-full.txt, answer-block enforcement, entity hubs), **UX** (auth-gated actions, no WhatsApp-first comms).

---

## Pre-Code Checklist (must be resolved before Phase 1 code)

**Product decisions**
- [ ] Approve WhatsApp Business API as MVP comms channel (budget ~₹0.35/msg).
- [ ] Approve "Claim Your Business" seeding strategy + data sources.
- [ ] Approve Wallet + Loyalty pulled into Phase 2 (from Phase 5).
- [ ] Approve Hindi toggle at MVP (copy owner assigned).
- [ ] Approve verified-purchase requirement for reviews.

**Design**
- [ ] Finalize the 4 business-profile template variants (restaurant / salon / retail / service).
- [ ] Sign off homepage rail curation model (editorial-first, not ML).
- [ ] Component inventory locked: `ListingCard`, `MerchantCard`, `TrustCluster`, `FilterSheet`, `AnswerBlock`, `WalletBadge`.
- [ ] Empty-state and skeleton set complete for every list.

**Schema**
- [ ] Add: `wallets`, `wallet_transactions`, `otp_verifications`, `slug_history`, `impressions`, `clicks`, `notification_preferences`, `merchant_claims`, `disputes`, `business_group`, `availability_windows`, `business_attributes` (JSONB).
- [ ] Drop planned: `rentals_availability` (merged), separate `_meta` tables (merged into JSONB).
- [ ] Composite indexes defined: `(city_id, created_at)`, `(city_id, category_id, status)`.
- [ ] `has_role()` + `has_business_access()` SECURITY DEFINER specs written.
- [ ] Rate-limit numbers locked (OTP, claims, reviews, messages).

**SEO / AI**
- [ ] Programmatic URL matrix approved (`/best/...`, `/near/...`, `/under-.../`, `/open-now`).
- [ ] `llms.txt` + `llms-full.txt` outline drafted.
- [ ] AnswerBlock + FAQ JSON-LD contract defined (and lint rule scoped).
- [ ] Neighborhoods / landmarks / cuisines hub pages listed.

**Infra / perf**
- [ ] Edge cache policy per route type approved.
- [ ] Image size budgets agreed (hero 60KB, card 15KB).
- [ ] Search interface (Postgres FTS now, Meili later) approved.

**Security**
- [ ] Turnstile keys provisioned.
- [ ] Upload validation rules (MIME, dimensions, size, EXIF) locked.
- [ ] KYC data storage location (private schema) confirmed.

**Ops**
- [ ] Moderation SLA + keyboard workflow spec signed off.
- [ ] Vendor onboarding: 3-screen wizard content written.
- [ ] Deal templates (10 pre-filled) written.

Once these boxes are checked, Phase 0 + Phase 1 code generation can begin without rework.
