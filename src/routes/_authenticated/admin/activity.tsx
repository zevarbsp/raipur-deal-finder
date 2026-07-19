import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin/AdminShell";
import { PanelCard } from "@/components/admin/KpiCard";
import { listActivity } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/activity")({
  head: () => ({ meta: [{ title: "Activity — Admin" }, { name: "robots", content: "noindex" }] }),
  component: ActivityPage,
});

function ActivityPage() {
  const load = useServerFn(listActivity);
  const q = useQuery({ queryKey: ["admin", "activity", "full"], queryFn: () => load({ data: { limit: 200 } }) });
  return (
    <AdminShell title="Activity Log">
      <PanelCard title="Recent activity (last 200)">
        {q.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !q.data || q.data.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="pb-2 pr-3 font-medium">When</th>
                  <th className="pb-2 pr-3 font-medium">Action</th>
                  <th className="pb-2 pr-3 font-medium">Entity</th>
                  <th className="pb-2 pr-3 font-medium">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {q.data.map((r: any) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="py-2 pr-3"><span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium">{r.action}</span></td>
                    <td className="py-2 pr-3 text-xs">{r.entity_type} <span className="text-muted-foreground">/ {r.entity_id ?? "—"}</span></td>
                    <td className="py-2 pr-3 text-foreground/80">{r.summary ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelCard>
    </AdminShell>
  );
}