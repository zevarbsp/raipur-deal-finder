import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ChevronRight, Inbox } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { adminListApplications } from "@/lib/onboarding.functions";
import { getVerticalConfig, type Vertical } from "@/lib/onboarding/config";

export const Route = createFileRoute("/_authenticated/admin/applications")({
  head: () => ({
    meta: [
      { title: "Applications — Admin" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminApplications,
});

function AdminApplications() {
  const load = useServerFn(adminListApplications);
  const q = useQuery({
    queryKey: ["admin", "applications"],
    queryFn: () => load({ data: {} }),
  });

  return (
    <AppShell>
      <main className="px-6 pt-12 pb-16">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Admin</p>
        <h1 className="mt-2 font-serif text-4xl italic leading-tight text-foreground">
          Vendor applications
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Review new business submissions. Approving publishes them to the directory.
        </p>

        <div className="mt-8">
          {q.isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-20 rounded-2xl" />
              ))}
            </div>
          ) : q.error ? (
            <EmptyState
              tone="error"
              icon={<AlertCircle className="size-5" />}
              title="Couldn't load applications"
              description={q.error instanceof Error ? q.error.message : "Please try again."}
              action={<Button variant="outline" onClick={() => q.refetch()}>Retry</Button>}
            />
          ) : (q.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Inbox className="size-5" />}
              title="No pending applications"
              description="New vendor submissions will appear here."
            />
          ) : (
            <ul className="space-y-2">
              {q.data!.map((a) => {
                const cfg = getVerticalConfig(a.vertical as Vertical);
                return (
                  <li key={a.id}>
                    <Link
                      to="/admin/applications/$id"
                      params={{ id: a.id }}
                      className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 transition hover:border-foreground/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {a.payload.business?.name ?? "Untitled business"}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {cfg.emoji} {cfg.label} · {a.payload.address?.area_name ?? "—"} · Submitted{" "}
                          {a.submitted_at ? new Date(a.submitted_at).toLocaleDateString() : "—"}
                        </p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </main>
    </AppShell>
  );
}