// Smart Dynamic Content Rotation — pure client utilities.
// Everyone in the same 30-minute window sees the same shuffle → cache-friendly.

export const ROTATION_MS = 30 * 60 * 1000;

export function getWindowKey(now = Date.now()): number {
  return Math.floor(now / ROTATION_MS);
}

export function msUntilNextWindow(now = Date.now()): number {
  return ROTATION_MS - (now % ROTATION_MS);
}

// mulberry32 — small, fast, deterministic
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic Fisher–Yates. Same (arr, seed) → same order. */
export function seededShuffle<T>(arr: readonly T[], seed: number | string): T[] {
  const s = typeof seed === "string" ? hashStr(seed) : seed >>> 0;
  const rng = mulberry32(s || 1);
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Shuffle deterministically for the current 30-min window, then take N. */
export function rotate<T>(items: readonly T[], scope: string, windowKey: number, take?: number): T[] {
  const shuffled = seededShuffle(items, `${scope}:${windowKey}`);
  return take != null ? shuffled.slice(0, take) : shuffled;
}

/** Push recently-viewed items to the end, preserving relative order otherwise. */
export function penalizeViewed<T>(
  items: T[],
  viewedIds: readonly string[],
  keyFn: (item: T) => string,
): T[] {
  if (!viewedIds.length) return items;
  const viewed = new Set(viewedIds);
  const fresh: T[] = [];
  const seen: T[] = [];
  for (const it of items) (viewed.has(keyFn(it)) ? seen : fresh).push(it);
  return [...fresh, ...seen];
}