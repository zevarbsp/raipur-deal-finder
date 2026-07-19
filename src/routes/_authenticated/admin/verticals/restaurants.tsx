import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/verticals/restaurants")({
  head: () => ({ meta: [{ title: "Restaurants — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Restaurants">
      <AdminPlaceholder title="Restaurants" description="Vertical-specific facets and listing management." />
    </AdminShell>
  ),
});
