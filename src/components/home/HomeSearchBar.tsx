import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search, ShieldCheck, Store, Tag } from "lucide-react";
import { universalSearch } from "@/lib/listings.functions";

function useDebounced<T>(value: T, delay = 200): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

function detailRouteFor(type: string): string {
  const map: Record<string, string> = {
    product: "/marketplace/$slug",
    service: "/services/$slug",
    property: "/property/$slug",
    rental: "/rentals/$slug",
    classified: "/buy-sell/$slug",
    job: "/jobs/$slug",
    event: "/events/$slug",
  };
  return map[type] ?? "/marketplace/$slug";
}

export function HomeSearchBar() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const debounced = useDebounced(q.trim(), 200);
  const navigate = useNavigate();
  const fn = useServerFn(universalSearch);
  const wrapRef = useRef<HTMLDivElement>(null);

  const { data, isFetching } = useQuery({
    queryKey: ["home-search", debounced],
    queryFn: () => fn({ data: { q: debounced } }),
    enabled: debounced.length >= 2,
    // Cache identical queries for 5 min to cut duplicate DB hits
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
  });

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const submit = () => {
    const term = q.trim();
    if (!term) return;
    setOpen(false);
    navigate({ to: "/search", search: { q: term } });
  };

  const merchants = data?.merchants ?? [];
  const listings = data?.listings ?? [];
  const showDropdown =
    open && debounced.length >= 2 && (isFetching || merchants.length > 0 || listings.length > 0 || !isFetching);

  return (
    <div ref={wrapRef} className="relative flex-1">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="relative block">
          <span className="sr-only">Search Raipur Deal</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder="Search shops, products, services, restaurants…"
            className="w-full rounded-2xl border border-border bg-card py-3 pl-11 pr-28 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl bg-foreground px-4 py-2 text-xs font-bold uppercase tracking-wide text-background hover:opacity-90"
          >
            Search
          </button>
        </label>
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-border bg-card shadow-xl">
          {isFetching && merchants.length === 0 && listings.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              Searching…
            </p>
          ) : merchants.length === 0 && listings.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              No matches for "{debounced}"
            </p>
          ) : (
            <>
              {merchants.length > 0 && (
                <div className="p-2">
                  <p className="px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Businesses
                  </p>
                  <ul>
                    {merchants.slice(0, 6).map((m) => (
                      <li key={m.id}>
                        <Link
                          to="/shops/$slug"
                          params={{ slug: m.slug }}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-muted"
                        >
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">
                            <Store className="size-4" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1 truncate text-sm font-semibold text-foreground">
                              {m.name}
                              {m.is_verified && (
                                <ShieldCheck className="size-3.5 text-accent" aria-label="Verified" />
                              )}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {m.category?.name ?? m.vertical}
                              {m.area?.name ? ` · ${m.area.name}` : ""}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {listings.length > 0 && (
                <div className="border-t border-border p-2">
                  <p className="px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Listings
                  </p>
                  <ul>
                    {listings.slice(0, 6).map((l) => (
                      <li key={l.id}>
                        <Link
                          to={detailRouteFor(l.type) as never}
                          params={{ slug: l.slug } as never}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-muted"
                        >
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-foreground/5 text-foreground">
                            <Tag className="size-4" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-foreground">
                              {l.title}
                            </span>
                            <span className="block truncate text-xs capitalize text-muted-foreground">
                              {l.type}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <button
                type="button"
                onClick={submit}
                className="block w-full border-t border-border px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-accent hover:bg-muted"
              >
                See all results for "{debounced}"
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}