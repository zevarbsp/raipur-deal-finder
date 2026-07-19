import { useCallback, useEffect, useState } from "react";

const KEY = "rd:recently-viewed";
const MAX = 30;

function read(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/**
 * localStorage ring buffer of recently viewed business/merchant IDs.
 * Use `push(id)` on detail pages; `ids` in rotation ranking.
 */
export function useRecentlyViewed() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    setIds(read());
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setIds(read());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const push = useCallback((id: string) => {
    if (typeof window === "undefined" || !id) return;
    const next = [id, ...read().filter((x) => x !== id)].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(next));
    setIds(next);
  }, []);

  return { ids, push } as const;
}