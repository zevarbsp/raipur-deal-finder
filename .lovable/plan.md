## AI Smart Trip Planner — Implementation Plan

Build inside existing Raipur Guide assistant. Reuse `places`, `merchants`, `listings` tables. No duplicate schemas.

### 1. Data & Storage
- New table `trip_plans` (user_id, title, params jsonb, itinerary jsonb, cost jsonb, weather jsonb, share_slug, created_at). RLS: owner-only + public read when `is_public=true` for share links.
- Reuse existing `saved_places` pattern for "Save Trip".
- No new merchant/place tables — always query DB first.

### 2. Server Functions (`src/lib/trip-planner.functions.ts`)
- `startTripPlan({ tripType })` → returns question set (15 supported trip types → adaptive question list).
- `buildTripPlan({ answers })` → the core:
  1. Query `places` by destination + trip_type flags (family/couple/kids/adventure/religious).
  2. Query `merchants` around each stop coord (haversine, verified/rating boost, category filter for hotels/restaurants/cafes/shopping/fuel/hospital/atm/pharmacy/parking).
  3. Query `listings` for current offers/events at those merchants.
  4. Call Gemini via Lovable AI gateway ONLY to compose narrative + time-slot assignment from the DB rows (structured JSON output). Never generate business names.
  5. Fetch weather via Google Maps Weather API through gateway (already connected).
  6. Estimate cost: fuel = distance * rate / mileage; hotel/food/entry from DB `price` fields with budget/standard/luxury tiers.
  7. Persist to `trip_plans`, return full plan.
- `saveTripPlan`, `getTripPlan(slug)`, `listMyTrips` — auth-scoped.

### 3. UI — Extend `RaipurGuide.tsx`
- Add "Plan a Trip" chip in quick actions. Opens `TripPlannerFlow` inside the same chat surface.
- **Wizard mode** (in-chat cards, not a modal):
  - Q1 Trip type (15 chips) → Q2 destination (autocomplete from `places` + freeform) → Q3–Q12 remaining questions (skippable, smart defaults).
- **Generated itinerary card** rendered as timeline: Morning → Breakfast → Fuel → Sightseeing → Lunch → Shopping → Tea → Sunset → Dinner → Hotel → Night → Return. Each slot shows a `GuideBusinessCard`/`GuidePlaceCard` with Call/WhatsApp/Directions.
- **Summary card**: duration, distance, cost tiers (Budget/Standard/Luxury), places covered.
- **Weather + Alerts strip**: pulls from Weather API; alerts derived from rain probability, temp >40°C, holiday flag, place `is_closed`.
- **Action buttons**: Open Route (Google Maps waypoint URL), Save (auth-gated), Share (copy `/trip/$slug`), Add to Calendar (.ics blob), Download PDF (client-side jsPDF), WhatsApp share.
- **Book Everything** button → routes to `/trip/$slug/book` showing categorized merchant list (hotels, restaurants, resorts, cab, photographers, adventure, wedding venues if trip type = wedding) — all filtered from `merchants` DB.

### 4. Public share route
- `src/routes/trip.$slug.tsx` — public read via server publishable client. SSR head with OG image (place cover), JSON-LD `TouristTrip` schema.

### 5. Interactive Map
- Existing `MapPicker` component + Google Maps browser key. Show polyline through stops, marker per category. Lazy-loaded.

### 6. Personalization
- Session `localStorage` key `rd:trip:prefs` stores last answers → pre-fills next wizard.
- Ranking boost for previously interacted merchants (reuse `use-recently-viewed`).

### 7. Cost rules (transparent)
- fuel: `distance_km * 2 * fuel_price / mileage` (car 15 / bike 45)
- hotel: nights * tier median (budget 1200 / standard 3000 / luxury 7000) or DB price when available
- food: adults*meals*tier (150/400/900) + children*0.5
- entry: sum of place `entry_fee`
- parking/misc: flat per day

### 8. Files
**New**
- `src/lib/trip-planner.functions.ts`
- `src/lib/trip-planner.ts` (types, question config, cost helpers)
- `src/components/assistant/TripPlannerFlow.tsx`
- `src/components/assistant/TripItinerary.tsx`
- `src/components/assistant/TripSummaryCard.tsx`
- `src/routes/trip.$slug.tsx`
- `src/routes/trip.$slug.book.tsx`
- Migration for `trip_plans`

**Edit**
- `src/components/assistant/RaipurGuide.tsx` — add "Plan a Trip" entry + render TripPlannerFlow
- `src/routes/sitemap[.]xml.tsx` — include public trips
- `src/components/layout/NavigationDrawer.tsx` — "My Trips" under account

### 9. Guardrails (per constitution)
- Reuse `GuideBusinessCard`, `GuidePlaceCard`, `ListingCard`, existing map component. No duplicate UI primitives.
- Zod validate every server fn input.
- Rate limit: max 20 plan builds/day/user (checked in server fn).
- AI cost control: single Gemini call per plan; itinerary cached in `trip_plans.itinerary`.
- All merchants/places come from DB — Gemini only orders & narrates.

### 10. Ship order
1. Migration + types.
2. Server functions (build/save/get/list).
3. TripPlannerFlow wizard + itinerary rendering inside Raipur Guide.
4. Public share route + Book Everything page.
5. PDF / calendar / WhatsApp export utilities.

Approve to start implementation.
