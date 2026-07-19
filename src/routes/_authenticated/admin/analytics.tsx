import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/analytics")({
  head: () => ({ meta: [{ title: "Analytics — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Analytics">
      <AdminPlaceholder title="Analytics" description="Visitor, business-view, call and search analytics." />
    </AdminShell>
  ),
});
