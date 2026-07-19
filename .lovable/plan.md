# Raipur Deal — Master UI & UX Polish

Scope: **polish only**. No layout, section order, branding, or component replacements. Every change is spacing, tokens, states, gestures, a11y, or loading behavior.

## 1. Design tokens (src/styles.css)
- Lock the semantic palette to the brief: `--primary #4F46E5`, `--secondary #7C3AED`, `--accent #F59E0B`, `--success #10B981`, `--background #FFFFFF`, `--card #F8FAFC`, `--foreground #111827`. Keep OKLCH conversion.
- Audit stray green usage; keep green only for `success` + online dots.
- Standardise: `--radius` (cards 16px, buttons 12px, pills 999px), `--shadow-sm/-md/-lg`, `--space-*` scale, one heading font + one body font already loaded in `__root.tsx` (no new fonts).
- One-time sweep for hardcoded hex / `bg-white` / `text-gray-*` in components → semantic tokens.

## 2. Buttons
- Consolidate to **primary** and **secondary** variants in `components/ui/button` (keep `ghost`/`icon` for existing needs but restyled to same radius/height family).
- Same height (h-11 desktop, h-12 mobile primary CTAs), same radius, same shadow, same hover (`opacity-90` + subtle lift).
- Ensure icon-only buttons have `aria-label` (accessibility sweep).

## 3. Cards
- Unify `MerchantCard`, `ListingCard`, `ListingItemCard`, place cards, blog cards:
  - Same corner radius (`rounded-2xl`), same padding (`p-4`), same shadow (`shadow-sm hover:shadow-md`), same image ratio (`aspect-[4/3]`), same button row alignment (bottom, full width on mobile).
- Add `BlurImage` skeleton to every card image that isn't already using it.

## 4. Homepage (src/routes/index.tsx)
- Keep exact section order: Hero → AI Trip Planner → Categories → Nearby → Trending Deals → Featured → Restaurants → Hotels → Events → Blogs → Footer.
- Only adjust: consistent section vertical rhythm (`py-10 md:py-14`), consistent heading style, consistent "See all" link style, remove double dividers.

## 5. Floating AI — Raipur Guide (RaipurGuide.tsx)
- Header: keep `#4F46E5 → #7C3AED` gradient, tighten padding, single-line title + subtitle.
- Welcome: replace long copy with `👋 Welcome to Raipur Deal` + `How can I help you today?`.
- Quick chips row: Places, Restaurants, Hotels, Shopping, Jobs, Hospitals, Plan My Trip — consistent pill style, horizontal scroll on mobile.
- Chat: modern bubbles (user gradient, AI neutral surface), typing dots animation, timestamp under each message, smooth auto-scroll, action buttons on business/place cards unchanged.

## 6. Tinder Deals gestures (SwipeDeals.tsx)
- Keep design. Tune Framer Motion drag:
  - Min swipe distance 40px to register intent.
  - Action commit threshold 120px OR velocity > 500.
  - `dragDirectionLock` so vertical page scroll wins by default.
  - Smooth `spring` snap-back (stiffness 300, damping 30).
  - First-visit hint via `localStorage("rd:swipe-hint-seen")`: "Swipe left to skip • Swipe right to add wishlist".

## 7. Place page & Business page
- Add **sticky bottom action bar** on mobile (Call / WhatsApp / Directions / Website) reusing existing buttons — no new components.
- Improve hierarchy: H1 size, meta chips spacing, section headings consistent with homepage rhythm.
- Ensure gallery, nearby, related, reviews sections already present just get spacing/heading polish.

## 8. Loading states
- Replace remaining spinners with skeleton blocks (cards, lists, detail hero) using a small `Skeleton` primitive that already exists (`components/ui/skeleton`).

## 9. Images
- Confirm every `<img>` uses `BlurImage` or has `loading="lazy" decoding="async"` + explicit `width`/`height` / `aspect-*` wrapper to prevent CLS. WebP already the default from earlier work.

## 10. Accessibility & responsive
- Tap targets ≥ 44px on all icon buttons (bottom nav, header actions, card CTAs).
- Focus-visible ring using `--ring` on interactive elements.
- Header `grid-cols-[minmax(0,1fr)_auto]` pattern where mobile rows currently wrap awkwardly.
- Verify contrast on muted text after palette lock.

## What will NOT change
- Route structure, section order, brand voice, hero content, Trip Planner highlight design, Navigation Drawer, sidebar widgets, database, server functions, business logic.

## Rollout order (small, verifiable steps)
1. Tokens + button/card primitives (foundation).
2. Homepage rhythm sweep.
3. Raipur Guide chat polish.
4. SwipeDeals gesture tuning + hint.
5. Place + Business sticky action bar & hierarchy.
6. Skeletons + a11y sweep.

Each step ships independently; preview stays functional throughout.

Approve to start with **Step 1 (tokens + buttons + cards)**.
