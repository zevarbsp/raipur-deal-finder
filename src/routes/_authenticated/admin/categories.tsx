import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/categories")({
  head: () => ({ meta: [{ title: "Categories — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Categories">
      <AdminPlaceholder title="Categories" description="Tree editor with drag-drop reorder, icons, colors and SEO." />
    </AdminShell>
  ),
});
