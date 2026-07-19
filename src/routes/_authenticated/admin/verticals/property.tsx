import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/verticals/property")({
  head: () => ({ meta: [{ title: "Property — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Property">
      <AdminPlaceholder title="Property" description="Vertical-specific facets and listing management." />
    </AdminShell>
  ),
});
