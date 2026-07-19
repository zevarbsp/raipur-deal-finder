import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/verticals/events")({
  head: () => ({ meta: [{ title: "Events — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Events">
      <AdminPlaceholder title="Events" description="Vertical-specific facets and listing management." />
    </AdminShell>
  ),
});
