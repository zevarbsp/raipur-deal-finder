import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin/AdminShell";
import { KpiCard, PanelCard } from "@/components/admin/KpiCard";
import { getAnalyticsOverview } from "@/lib/admin/admin.functions";
import { Activity, Bot, Search, Clock } from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar,
} from "recharts";

export const Route = createFileRoute("/_authenticated/admin/analytics")({
  head: () => ({ meta: [{ title: "Analytics — Admin" }, { name: "robots", content: "noindex" }] }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const load = useServerFn(getAnalyticsOverview);
  const q = useQuery({ queryKey: ["admin", "analytics"], queryFn: () => load() });
  const d = q.data;

  return (
    <AdminShell title="Analytics">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">Last 30 days of admin actions, AI usage and searches.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-4">
        <KpiCard label="Admin actions" value={d?.totals.activity ?? 0} icon={Activity} />
        <KpiCard label="AI conversations" value={d?.totals.ai ?? 0} icon={Bot} tone="info" />
        <KpiCard label="Tokens used" value={d?.totals.totalTokens ?? 0} icon={Search} tone="success" />
        <KpiCard label="Avg latency" value={`${d?.totals.avgLatency ?? 0} ms`} icon={Clock} tone="warning" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard title="Admin activity (daily)">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={d?.activityByDay ?? []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </PanelCard>

        <PanelCard title="AI conversations (daily)">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={d?.aiByDay ?? []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </PanelCard>

        <PanelCard title="Top admin actions">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={d?.topActions ?? []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </PanelCard>

        <PanelCard title="AI conversation modes">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={d?.topModes ?? []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </PanelCard>
      </div>

      <div className="mt-4">
        <PanelCard title="Top searches">
          {q.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (d?.topSearches?.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No searches recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="pb-2 pr-3 font-medium">Query</th>
                    <th className="pb-2 pr-3 font-medium">Hits</th>
                    <th className="pb-2 pr-3 font-medium">Last searched</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {d!.topSearches.map((s: any) => (
                    <tr key={s.query}>
                      <td className="py-2 pr-3 font-medium">{s.query}</td>
                      <td className="py-2 pr-3 tabular-nums">{s.hits}</td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">
                        {s.last_searched_at ? new Date(s.last_searched_at).toLocaleString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PanelCard>
      </div>
    </AdminShell>
  );
}