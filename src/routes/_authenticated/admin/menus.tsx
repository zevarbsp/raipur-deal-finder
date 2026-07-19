import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/menus")({
  head: () => ({ meta: [{ title: "Menus — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Menus">
      <AdminPlaceholder title="Menus" description="Header, footer and bottom-nav editor." />
    </AdminShell>
  ),
});
