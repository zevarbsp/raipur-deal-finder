import { Link } from "@tanstack/react-router";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useMemo } from "react";
import { ShieldCheck, Star, Sparkles } from "lucide-react";
import { getRotatedMerchants, type RotationMerchant } from "@/lib/rotation.functions";
import { rotate, penalizeViewed } from "@/lib/rotation";
import { useRotationWindow } from "@/hooks/use-rotation-window";
import { useRecentlyViewed } from "@/hooks/use-recently-viewed";
import { useLocation as useUserLocation } from "@/hooks/use-location";

function isPremium(m: RotationMerchant, now: number): boolean {
  if (!m.plan_id) return false;
  if (!m.plan_expires_at) return true;
  return new Date(m.plan_expires_at).getTime() > now;
}

function scopeKey(mode: "recent" | "trending", area: string | null): string {
  return `merchants:${mode}:${area ?? "all"}`;
}

export function RotatingMerchants({
  mode,
  title,
  eyebrow,
  limit = 8,
}: {
  mode: "recent" | "trending";
  title: string;
  eyebrow: string;
  limit?: number;
}) {
  const windowKey = useRotationWindow();
  const { location } = useUserLocation();
  // location.area is a human label; keep null until we resolve slugs.
  const areaSlug: string | null = null;
  void location;
  const { ids: viewed } = useRecentlyViewed();

  const { data: pool = [] } = useQuery({
    queryKey: ["rot-merchants", mode, areaSlug, windowKey],
    queryFn: () =>
      getRotatedMerchants({
        data: { mode, area: areaSlug ?? undefined, limit, windowKey },
      }),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });

  const items = useMemo(() => {
    if (!pool.length) return [] as RotationMerchant[];
    const now = Date.now();
    // Premium listings get an extra copy in the pool → higher chance to surface.
    const boosted: RotationMerchant[] = [];
    for (const m of pool) {
      boosted.push(m);
      if (isPremium(m, now)) boosted.push(m);
    }
    // Deterministic per-window shuffle for fair exposure, then dedupe.
    const seen = new Set<string>();
    const uniq = rotate(boosted, scopeKey(mode, areaSlug), windowKey).filter((m) => {
      if (seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    });
    // Push recently-viewed to the end to reduce repetition.
    const ranked = penalizeViewed(uniq, viewed, (m) => m.id);
    return ranked.slice(0, limit);
  }, [pool, mode, areaSlug, windowKey, viewed, limit]);

  if (!items.length) return null;

  return (
    <section className="px-4 md:px-6">
      <header className="mb-4 flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
            {eyebrow}
          </p>
          <h2 className="truncate text-xl font-bold tracking-tight text-foreground">
            {title}
          </h2>
        </div>
        <Link
          to="/shops"
          className="shrink-0 text-xs font-bold uppercase tracking-wide text-accent hover:opacity-80"
        >
          Browse local shops
        </Link>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((m) => {
          const premium = isPremium(m, Date.now());
          return (
            <li key={m.id} className="contents">
              <Link
                to="/shops/$slug"
                params={{ slug: m.slug }}
                className="group flex h-full flex-col rounded-3xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-lg"
              >
                <div className="mb-3 flex items-start gap-3">
                <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-foreground font-bold text-background">
                  {m.logo_url ? (
                    <img
                      src={m.logo_url}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    m.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-sm font-bold text-foreground">
                      {m.name}
                    </h3>
                    {m.is_verified && (
                      <ShieldCheck
                        className="size-4 shrink-0 text-accent"
                        aria-label="Verified"
                      />
                    )}
                    {premium && (
                      <Sparkles
                        className="size-3.5 shrink-0 text-amber-500"
                        aria-label="Premium"
                      />
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {m.category?.name ?? m.vertical}
                    {m.area?.name ? ` · ${m.area.name}` : ""}
                  </p>
                  </div>
                </div>
                <div className="mb-4 flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1 font-semibold text-foreground">
                  <Star className="size-3.5 fill-accent text-accent" aria-hidden />
                  {Number(m.rating_avg).toFixed(1)}
                  <span className="font-normal text-muted-foreground">
                    ({m.rating_count})
                  </span>
                </span>
                </div>
                <span className="mt-auto block rounded-full bg-foreground py-2 text-center text-xs font-bold text-background transition-opacity group-hover:opacity-90">
                  View details
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}