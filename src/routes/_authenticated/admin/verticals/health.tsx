import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/verticals/health")({
  head: () => ({ meta: [{ title: "Health — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Health">
      <AdminPlaceholder title="Health" description="Vertical-specific facets and listing management." />
    </AdminShell>
  ),
});
