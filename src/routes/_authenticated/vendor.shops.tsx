import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Plus, Store, AlertCircle, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { listMyShops } from "@/lib/shops.functions";

export const Route = createFileRoute("/_authenticated/vendor/shops")({
  head: () => ({
    meta: [
      { title: "Your businesses — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MyShopsPage,
});

function MyShopsPage() {
  const load = useServerFn(listMyShops);
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["vendor", "shops"],
    queryFn: () => load(),
  });

  return (
    <AppShell>
      <main className="px-6 pt-12 pb-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Vendor
            </p>
            <h1 className="mt-2 font-serif text-4xl italic leading-tight text-foreground">
              Your businesses
            </h1>
          </div>
          <Button asChild size="sm" className="rounded-full">
            <Link to="/shops/new">
              <Plus className="mr-1 size-4" aria-hidden />
              New
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="mt-8 space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            className="mt-8"
            tone="error"
            icon={<AlertCircle className="size-5" />}
            title="Couldn't load your businesses"
            description={error instanceof Error ? error.message : "Please try again."}
            action={
              <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
                {isRefetching ? "Retrying…" : "Try again"}
              </Button>
            }
          />
        ) : !data || data.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={<Store className="size-5" />}
            title="No businesses yet"
            description="List your first shop, café, salon or service to appear in the Raipur directory."
            action={
              <Button asChild className="rounded-full">
                <Link to="/shops/new">
                  <Plus className="mr-1 size-4" aria-hidden />
                  Add your business
                </Link>
              </Button>
            }
          />
        ) : (
          <ul className="mt-8 space-y-3">
            {data.map((shop) => {
              const cover = shop.cover_image_url ?? "/placeholder.svg";
              return (
                <li key={shop.id}>
                  <Link
                    to="/vendor/shops/$id"
                    params={{ id: shop.id }}
                    className="flex gap-3 rounded-2xl bg-card p-3 ring-1 ring-border transition-shadow hover:shadow-md"
                  >
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                      <img
                        src={cover}
                        alt=""
                        loading="lazy"
                        width={160}
                        height={160}
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                      <p className="font-mono text-[10px] uppercase tracking-tighter text-muted-foreground">
                        {shop.category?.name ?? "Shop"} · {shop.area?.name ?? "Raipur"}
                      </p>
                      <h3 className="mt-0.5 truncate text-sm font-bold text-foreground">
                        {shop.name}
                      </h3>
                      {shop.tagline && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                          {shop.tagline}
                        </p>
                      )}
                      <div className="mt-1.5">
                        <StatusBadge status={shop.status} published={shop.is_published} />
                      </div>
                    </div>
                    <ArrowRight
                      className="mt-1 size-4 shrink-0 self-center text-muted-foreground"
                      aria-hidden
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </AppShell>
  );
}
