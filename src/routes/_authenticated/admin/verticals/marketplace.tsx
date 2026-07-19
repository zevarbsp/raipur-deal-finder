import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/verticals/marketplace")({
  head: () => ({ meta: [{ title: "Marketplace — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Marketplace">
      <AdminPlaceholder title="Marketplace" description="Vertical-specific facets and listing management." />
    </AdminShell>
  ),
});
