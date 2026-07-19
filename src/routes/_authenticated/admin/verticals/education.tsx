import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/verticals/education")({
  head: () => ({ meta: [{ title: "Education — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Education">
      <AdminPlaceholder title="Education" description="Vertical-specific facets and listing management." />
    </AdminShell>
  ),
});
