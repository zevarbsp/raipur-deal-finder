import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/media")({
  head: () => ({ meta: [{ title: "Media Library — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Media Library">
      <AdminPlaceholder title="Media Library" description="Folders, WebP conversion, bulk operations." />
    </AdminShell>
  ),
});
