import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { PanelCard } from "@/components/admin/KpiCard";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { getDemoStats, purgeDemoData } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/demo-data")({
  head: () => ({ meta: [{ title: "Demo Data — Admin" }, { name: "robots", content: "noindex" }] }),
  component: DemoDataPage,
});

function DemoDataPage() {
  const qc = useQueryClient();
  const statsFn = useServerFn(getDemoStats);
  const purgeFn = useServerFn(purgeDemoData);
  const q = useQuery({ queryKey: ["admin", "demo-stats"], queryFn: () => statsFn() });
  const [busy, setBusy] = useState<string | null>(null);

  const purge = async (table: "merchants" | "listings") => {
    if (!confirm(`Delete ALL demo rows from ${table}? This cannot be undone.`)) return;
    setBusy(table);
    try {
      const r = await purgeFn({ data: { table } });
      toast.success(`Deleted ${r.deleted} rows`);
      qc.invalidateQueries({ queryKey: ["admin", "demo-stats"] });
    } catch (e: any) { toast.error(e.message ?? "Purge failed"); }
    finally { setBusy(null); }
  };

  return (
    <AdminShell title="Demo Data">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Demo Data</h1>
        <p className="text-sm text-muted-foreground">
          Rows marked <code className="rounded bg-muted px-1">is_demo = true</code> are seed content. Purge them before going live.
        </p>
      </div>

      <PanelCard title="Seed rows per table">
        {q.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : (
          <ul className="divide-y divide-border">
            {(q.data ?? []).map((r) => (
              <li key={r.table} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium">{r.table}</p>
                  <p className="text-xs text-muted-foreground">{r.count} demo row{r.count === 1 ? "" : "s"}</p>
                </div>
                <Button variant="destructive" size="sm" disabled={busy === r.table || r.count === 0}
                  onClick={() => purge(r.table as "merchants" | "listings")}>
                  <Trash2 className="size-4 mr-1" />
                  {busy === r.table ? "Purging…" : "Purge demo"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </PanelCard>
    </AdminShell>
  );
}