import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/blog")({
  head: () => ({ meta: [{ title: "Blog — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Blog">
      <AdminPlaceholder title="Blog" description="Rich editor, scheduled publishing, OG images." />
    </AdminShell>
  ),
});
