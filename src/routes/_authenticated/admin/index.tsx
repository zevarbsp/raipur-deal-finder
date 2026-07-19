import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import {
  Store, Users, ClipboardList, MessageSquare, Sparkles, ShoppingBag,
  AlertCircle, Activity,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { KpiCard, PanelCard } from "@/components/admin/KpiCard";
import {
  getDashboardStats, getGrowthChart, getTopAreas, getRecentActivity,
} from "@/lib/admin/admin.functions";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Dashboard — Admin" }, { name: "robots", content: "noindex" }] }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const statsFn = useServerFn(getDashboardStats);
  const growthFn = useServerFn(getGrowthChart);
  const areasFn = useServerFn(getTopAreas);
  const activityFn = useServerFn(getRecentActivity);

  const stats = useQuery({ queryKey: ["admin", "stats"], queryFn: () => statsFn() });
  const growth = useQuery({ queryKey: ["admin", "growth"], queryFn: () => growthFn() });
  const areas = useQuery({ queryKey: ["admin", "areas"], queryFn: () => areasFn() });
  const activity = useQuery({ queryKey: ["admin", "activity"], queryFn: () => activityFn() });

  const s = stats.data;

  return (
    <AdminShell title="Dashboard">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Here's what's happening across Raipur Deal today.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <KpiCard label="Businesses" value={s?.merchants ?? "—"} icon={Store} />
        <KpiCard label="Listings" value={s?.listings ?? "—"} icon={ShoppingBag} tone="info" />
        <KpiCard label="Users" value={s?.users ?? "—"} icon={Users} tone="info" />
        <KpiCard label="Reviews" value={s?.reviews ?? "—"} icon={MessageSquare} />
        <KpiCard label="Pending Businesses" value={s?.pendingMerchants ?? "—"} icon={AlertCircle} tone="warning" />
        <KpiCard label="Pending Reviews" value={s?.pendingReviews ?? "—"} icon={AlertCircle} tone="warning" />
        <KpiCard label="Vendor Applications" value={s?.pendingApplications ?? "—"} icon={ClipboardList} tone="warning" />
        <KpiCard label="AI Searches Today" value={s?.aiSearchesToday ?? "—"} icon={Sparkles} tone="success" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PanelCard title="Business growth">
            <div className="h-64">
              {growth.data && growth.data.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={growth.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                    <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="grid h-full place-items-center text-sm text-muted-foreground">No data yet.</p>
              )}
            </div>
          </PanelCard>
        </div>
        <PanelCard title="Top areas">
          <div className="h-64">
            {areas.data && areas.data.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={areas.data} layout="vertical">
                  <XAxis type="number" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <YAxis type="category" dataKey="name" width={90} fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="grid h-full place-items-center text-sm text-muted-foreground">No data yet.</p>
            )}
          </div>
        </PanelCard>
      </div>

      <div className="mt-6">
        <PanelCard title="Recent admin activity">
          {activity.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : !activity.data || activity.data.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Activity className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No activity yet. Actions you take in admin will show up here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {activity.data.map((a: any) => (
                <li key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{a.summary ?? `${a.action} ${a.entity_type}`}</p>
                    <p className="text-xs text-muted-foreground">{a.entity_type} · {a.entity_id ?? "—"}</p>
                  </div>
                  <time className="shrink-0 text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</time>
                </li>
              ))}
            </ul>
          )}
        </PanelCard>
      </div>
    </AdminShell>
  );
}