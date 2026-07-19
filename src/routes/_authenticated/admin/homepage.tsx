import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/homepage")({
  head: () => ({ meta: [{ title: "Homepage Builder — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Homepage Builder">
      <AdminPlaceholder title="Homepage Builder" description="Drag-drop sections with live preview." />
    </AdminShell>
  ),
});
