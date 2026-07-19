import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/verticals/jobs")({
  head: () => ({ meta: [{ title: "Jobs — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Jobs">
      <AdminPlaceholder title="Jobs" description="Vertical-specific facets and listing management." />
    </AdminShell>
  ),
});
