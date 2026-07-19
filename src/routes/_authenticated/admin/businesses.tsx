import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/businesses")({
  head: () => ({ meta: [{ title: "Businesses — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Businesses">
      <AdminPlaceholder title="Businesses" description="Full CRUD, bulk actions, faceted filters, side-drawer editor." />
    </AdminShell>
  ),
});
