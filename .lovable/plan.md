# Smart Dynamic Content Rotation

Rotate all homepage sections except **Featured Businesses** every 30 minutes with a fair, weighted, location-aware mix — no page flicker, no full reloads.

## Architecture

**Deterministic 30-min window** = `Math.floor(Date.now() / (30*60*1000))`. Used as:
- Cache key (React Query `queryKey`)
- Random seed for shuffling (so all users in the same window see the same order → PostgreSQL/CDN caching works, but ordering still varies per window)

**Weighted scoring** (server-side, in SQL):
```
score =  (rating * 10)
       + (is_verified ? 15 : 0)
       + (is_premium  ? 25 : 0)
       + (recency_boost)                    -- newer listings get small boost
       + (nearby_boost by area/pincode)
       + (fairness_jitter based on window)  -- pseudo-random per window
       - (recently_viewed_penalty)          -- client-side re-rank
```

Order = `ORDER BY score DESC, random_seeded ASC LIMIT N*3` on the server; client trims to N and applies "recently viewed" penalty locally.

## Sections rotated

Deals, Restaurants, Services, Products, Jobs, Property, Events, Offers, Blogs, Recently Added, Trending.
**Featured Businesses stays static** (existing curated list).

## Technical

### 1. New server fn `src/lib/rotation.functions.ts`
- `getRotatedSection({ vertical, limit, windowKey, area? })` — returns weighted, seeded listings from `listings` / `merchants` / `blog_posts`.
- Uses `setseed(<window-derived float>)` + `random()` in a single query for deterministic shuffle within a 30-min window.
- Filters by `area` (from `useLocation()` when available) to prioritize nearby.
- `getRecentlyAdded`, `getTrending` (order by created_at / view proxy).

### 2. Recently viewed store `src/hooks/use-recently-viewed.tsx`
- `localStorage` ring buffer (last 30 merchant IDs).
- Exposes `penalize(list)` that pushes viewed items down.

### 3. Homepage integration `src/routes/index.tsx`
- Wrap each rotating section in a `<RotatingSection vertical="restaurants" />` component using `useQuery` with:
  - `queryKey: ["rot", vertical, windowKey, area]`
  - `staleTime: 30 * 60 * 1000`
  - `placeholderData: keepPreviousData` → no flicker on swap
  - `refetchInterval: 30 * 60 * 1000`
- Featured Businesses stays as-is (no change).

### 4. Cache behavior
- 30-min server response cache via `Cache-Control` header on server fn response.
- Same window key across all users → warm cache after first hit.
- Only the affected section re-renders (React Query per-section keys).

## Files

- `src/lib/rotation.functions.ts` — server fns (new)
- `src/hooks/use-recently-viewed.tsx` — client store (new)
- `src/components/home/RotatingSection.tsx` — wrapper (new)
- `src/routes/index.tsx` — swap current static arrays for `<RotatingSection>` calls
- Migration: add index on `listings(vertical, is_published, rating DESC)` if missing

## Non-goals

- No auth changes, no schema changes beyond one index.
- Featured Businesses untouched.
- No admin UI (weights hardcoded, tuneable later).
