import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Plus, Store, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { listMyShops } from "@/lib/shops.functions";

export const Route = createFileRoute("/_authenticated/vendor")({
  head: () => ({
    meta: [
      { title: "Vendor dashboard — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: VendorHome,
});

type Stat = {
  label: string;
  value: number;
  icon: typeof Store;
  tone: "muted" | "warn" | "ok" | "err";
};

function VendorHome() {
  const load = useServerFn(listMyShops);
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["vendor", "shops"],
    queryFn: () => load(),
  });

  const stats: Stat[] = [
    {
      label: "Total",
      value: data?.length ?? 0,
      icon: Store,
      tone: "muted",
    },
    {
      label: "In review",
      value: data?.filter((s) => s.status === "pending").length ?? 0,
      icon: Clock,
      tone: "warn",
    },
    {
      label: "Approved",
      value: data?.filter((s) => s.status === "approved").length ?? 0,
      icon: CheckCircle2,
      tone: "ok",
    },
    {
      label: "Rejected",
      value: data?.filter((s) => s.status === "rejected").length ?? 0,
      icon: AlertCircle,
      tone: "err",
    },
  ];

  return (
    <AppShell>
      <main className="px-6 pt-12 pb-8">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">
          Vendor
        </p>
        <h1 className="mt-2 font-serif text-4xl italic leading-tight text-foreground">
          Your businesses
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Manage every listing you own on Raipur Deal — track approval, edit
          details, and publish updates.
        </p>

        {isLoading ? (
          <div className="mt-8 grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            className="mt-8"
            tone="error"
            icon={<AlertCircle className="size-5" />}
            title="Couldn't load your dashboard"
            description={error instanceof Error ? error.message : "Please try again."}
            action={
              <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
                {isRefetching ? "Retrying…" : "Try again"}
              </Button>
            }
          />
        ) : (
          <>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {stats.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.label}
                    className="rounded-2xl border border-border bg-card p-4"
                  >
                    <Icon
                      className={
                        s.tone === "ok"
                          ? "size-4 text-emerald-600"
                          : s.tone === "warn"
                            ? "size-4 text-amber-600"
                            : s.tone === "err"
                              ? "size-4 text-rose-600"
                              : "size-4 text-muted-foreground"
                      }
                      aria-hidden
                    />
                    <p className="mt-3 font-serif text-3xl italic text-foreground">
                      {s.value}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {s.label}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 grid gap-3">
              <Button asChild className="h-12 rounded-2xl">
                <Link to="/vendor/shops">Manage businesses</Link>
              </Button>
              <Button asChild variant="outline" className="h-12 rounded-2xl">
                <Link to="/shops/new">
                  <Plus className="mr-1.5 size-4" aria-hidden />
                  Add new business
                </Link>
              </Button>
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}
