import { areaDirectorySlug, localPageHead } from "@/lib/seo/local-seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useMemo } from "react";
import { BadgeCheck, Grid3x3, List, MapPin, Phone, Star } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import {
  listDirectory,
  listDirectoryFacets,
  type DirectoryListItem,
} from "@/lib/directory.functions";
import { DIRECTORY_GROUPS } from "@/lib/directory-groups";
import { VERTICAL_LABEL } from "@/lib/shops";
import { cn } from "@/lib/utils";

const directorySearch = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  area: z.string().optional(),
  vertical: z.string().optional(),
  verified: z.boolean().optional(),
  minRating: z.number().optional(),
  sort: z.enum(["featured", "rating", "newest", "name"]).optional(),
  view: z.enum(["grid", "list"]).optional(),
});

const facetsQO = queryOptions({
  queryKey: ["directory", "facets"],
  queryFn: () => listDirectoryFacets(),
});

const listQO = (input: Record<string, unknown>) =>
  queryOptions({
    queryKey: ["directory", "list", input],
    queryFn: () => listDirectory({ data: input }),
  });

export const Route = createFileRoute("/directory")({
  validateSearch: directorySearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(facetsQO),
      context.queryClient.ensureQueryData(
        listQO({
          q: deps.q,
          category: deps.category,
          area: deps.area,
          vertical: deps.vertical,
          verified: deps.verified,
          minRating: deps.minRating,
          sort: deps.sort,
        }),
      ),
    ]);
    return { filtered: Boolean(deps.q || deps.category || deps.area || deps.vertical || deps.verified || deps.minRating) };
  },
  head: ({ loaderData }) => localPageHead("/directory", "Raipur Business Directory | Local Shops & Services", "Discover shops and businesses in Raipur, Chhattisgarh. Browse by neighbourhood or category and find listed contact details.", loaderData?.filtered ?? false),
  errorComponent: ({ error }) => (
    <SiteLayout>
      <div className="p-8 text-sm text-destructive">{error.message}</div>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <div className="p-8 text-sm">Directory not found.</div>
    </SiteLayout>
  ),
  component: DirectoryPage,
});

function DirectoryPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/directory" });
  const { data: facets } = useSuspenseQuery(facetsQO);
  const { data: rows } = useSuspenseQuery(
    listQO({
      q: search.q,
      category: search.category,
      area: search.area,
      vertical: search.vertical,
      verified: search.verified,
      minRating: search.minRating,
      sort: search.sort,
    }),
  );
  const view = search.view ?? "grid";

  const setSearch = (patch: Partial<typeof search>) =>
    navigate({
      search: (prev: typeof search) => {
        const next: typeof search = { ...prev, ...patch };
        (Object.keys(next) as (keyof typeof next)[]).forEach((k) => {
          if (next[k] === undefined || next[k] === "" || next[k] === false)
            delete next[k];
        });
        return next;
      },
      replace: true,
    });

  const categoriesForVertical = useMemo(() => {
    if (!search.vertical) return facets.categories;
    return facets.categories.filter((c) => c.vertical === search.vertical);
  }, [facets.categories, search.vertical]);

  return (
    <SiteLayout>
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Directory · Raipur
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
            Local businesses in Raipur, Chhattisgarh
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Browse verified shops, restaurants, salons, doctors, schools,
            services and more — with photos, ratings and instant contact.
          </p>

          <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
            <input
              type="search"
              defaultValue={search.q ?? ""}
              onChange={(e) => setSearch({ q: e.target.value || undefined })}
              placeholder="Search businesses by name…"
              className="w-full rounded-full border border-border bg-card px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring md:max-w-md"
            />
            <div className="flex items-center gap-2">
              <select
                value={search.sort ?? "featured"}
                onChange={(e) =>
                  setSearch({
                    sort: e.target.value as typeof search.sort,
                  })
                }
                className="rounded-full border border-border bg-card px-4 py-2 text-sm"
                aria-label="Sort by"
              >
                <option value="featured">Featured</option>
                <option value="rating">Top rated</option>
                <option value="newest">Newest</option>
                <option value="name">A → Z</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setSearch({ verified: search.verified ? undefined : true })
                }
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium",
                  search.verified
                    ? "bg-foreground text-background"
                    : "border border-border bg-card",
                )}
              >
                Verified only
              </button>
              <div className="ml-auto flex overflow-hidden rounded-full border border-border bg-card">
                <ViewButton
                  active={view === "grid"}
                  onClick={() => setSearch({ view: "grid" })}
                  icon={<Grid3x3 className="size-4" aria-hidden />}
                  label="Grid"
                />
                <ViewButton
                  active={view === "list"}
                  onClick={() => setSearch({ view: "list" })}
                  icon={<List className="size-4" aria-hidden />}
                  label="List"
                />
              </div>
            </div>
          </div>

          <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
            <Chip
              active={!search.vertical}
              onClick={() =>
                setSearch({ vertical: undefined, category: undefined })
              }
              label="All"
            />
            {DIRECTORY_GROUPS.slice(1).map((g) => (
              <Link
                key={g.slug}
                to="/directory/$slug"
                params={{ slug: g.slug }}
                className="whitespace-nowrap rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground hover:border-foreground/40"
              >
                {g.title}
              </Link>
            ))}
          </div>

          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
            <Chip
              active={!search.area}
              onClick={() => setSearch({ area: undefined })}
              size="sm"
              label="Any area"
            />
            {facets.areas.map((a) => (
              <Chip
                key={a.slug}
                active={search.area === a.slug}
                onClick={() => setSearch({ area: a.slug })}
                size="sm"
                label={a.name}
              />
            ))}
          </div>

          <nav aria-label="Browse localities in Raipur" className="mt-5">
            <h2 className="text-sm font-semibold">Shops & businesses by area</h2>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {facets.areas.map((area) => (
                <li key={area.slug}><Link to="/directory/$slug" params={{ slug: areaDirectorySlug(area.slug) }} className="underline-offset-4 hover:underline">{area.name}, Raipur</Link></li>
              ))}
            </ul>
          </nav>
          {categoriesForVertical.length > 0 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              <Chip
                active={!search.category}
                onClick={() => setSearch({ category: undefined })}
                size="sm"
                label="All categories"
              />
              {categoriesForVertical.slice(0, 30).map((c) => (
                <Chip
                  key={c.slug}
                  active={search.category === c.slug}
                  onClick={() => setSearch({ category: c.slug })}
                  size="sm"
                  label={c.name}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        <p className="mb-4 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{rows.length}</span>{" "}
          {rows.length === 1 ? "business" : "businesses"} listed
        </p>
        {rows.length === 0 ? (
          <EmptyDirectory />
        ) : view === "grid" ? (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((m) => (
              <li key={m.id}>
                <DirectoryCard merchant={m} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-3">
            {rows.map((m) => (
              <li key={m.id}>
                <DirectoryRow merchant={m} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </SiteLayout>
  );
}

function ViewButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "flex items-center gap-1 px-3 py-2 text-xs",
        active ? "bg-foreground text-background" : "text-foreground",
      )}
    >
      {icon}
    </button>
  );
}

function Chip({
  active,
  onClick,
  label,
  size = "md",
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  size?: "md" | "sm";
}) {
  const base =
    size === "sm"
      ? "whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium"
      : "whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium";
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        base,
        active
          ? "bg-foreground text-background"
          : "border border-border bg-card text-foreground",
      )}
    >
      {label}
    </button>
  );
}

export function DirectoryCard({ merchant }: { merchant: DirectoryListItem }) {
  const cover =
    merchant.cover_image_url ?? merchant.logo_url ?? "/placeholder.svg";
  return (
    <Link
      to="/shops/$slug"
      params={{ slug: merchant.slug }}
      className="group block overflow-hidden rounded-2xl bg-card ring-1 ring-border transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-video overflow-hidden bg-muted">
        <img
          src={cover}
          alt={merchant.name}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {merchant.is_verified && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold shadow-sm">
            <BadgeCheck className="size-3 text-accent" aria-hidden />
            Verified
          </span>
        )}
        <span className="absolute right-2 top-2 rounded-full bg-background/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-tight shadow-sm">
          {VERTICAL_LABEL[merchant.vertical] ?? merchant.vertical}
        </span>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-sm font-bold text-foreground">
            {merchant.name}
          </h3>
          {merchant.rating_count > 0 && (
            <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold">
              <Star
                className="size-3 fill-accent stroke-accent"
                aria-hidden
              />
              {Number(merchant.rating_avg).toFixed(1)}
            </span>
          )}
        </div>
        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
          <MapPin className="size-3" aria-hidden />
          <span className="truncate">
            {merchant.area?.name ?? merchant.city ?? "Raipur"}
            {merchant.category?.name ? ` · ${merchant.category.name}` : ""}
          </span>
        </p>
        {merchant.phone_e164 && (
          <p className="mt-2 flex items-center gap-1 text-xs font-medium">
            <Phone className="size-3" aria-hidden />
            {merchant.phone_e164}
          </p>
        )}
      </div>
    </Link>
  );
}

function DirectoryRow({ merchant }: { merchant: DirectoryListItem }) {
  const cover =
    merchant.cover_image_url ?? merchant.logo_url ?? "/placeholder.svg";
  return (
    <div className="flex gap-4 rounded-2xl bg-card p-3 ring-1 ring-border">
      <Link
        to="/shops/$slug"
        params={{ slug: merchant.slug }}
        className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted"
      >
        <img
          src={cover}
          alt={merchant.name}
          loading="lazy"
          className="size-full object-cover"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <Link
          to="/shops/$slug"
          params={{ slug: merchant.slug }}
          className="truncate text-sm font-bold text-foreground hover:underline"
        >
          {merchant.name}
          {merchant.is_verified && (
            <BadgeCheck
              className="ml-1 inline size-3.5 text-accent"
              aria-label="Verified"
            />
          )}
        </Link>
        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
          {VERTICAL_LABEL[merchant.vertical] ?? merchant.vertical}
          {merchant.category?.name ? ` · ${merchant.category.name}` : ""} ·{" "}
          {merchant.area?.name ?? merchant.city ?? "Raipur"}
        </p>
        {merchant.address && (
          <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
            {merchant.address}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {merchant.rating_count > 0 && (
            <span className="flex items-center gap-0.5 text-xs font-semibold">
              <Star
                className="size-3 fill-accent stroke-accent"
                aria-hidden
              />
              {Number(merchant.rating_avg).toFixed(1)}
              <span className="ml-1 text-muted-foreground">
                ({merchant.rating_count})
              </span>
            </span>
          )}
          {merchant.phone_e164 && (
            <a
              href={`tel:${merchant.phone_e164}`}
              className="rounded-full border border-border px-3 py-1 text-[11px] font-semibold"
            >
              Call
            </a>
          )}
          {merchant.whatsapp_e164 && (
            <a
              href={`https://wa.me/${merchant.whatsapp_e164.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer noopener"
              className="rounded-full border border-border px-3 py-1 text-[11px] font-semibold"
            >
              WhatsApp
            </a>
          )}
          <Link
            to="/shops/$slug"
            params={{ slug: merchant.slug }}
            className="ml-auto rounded-full bg-foreground px-3 py-1 text-[11px] font-semibold text-background"
          >
            View profile
          </Link>
        </div>
      </div>
    </div>
  );
}

function EmptyDirectory() {
  return (
    <div className="rounded-2xl border border-dashed border-border p-10 text-center">
      <p className="text-sm font-semibold">No businesses match your filters.</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Try clearing filters or exploring another category.
      </p>
    </div>
  );
}