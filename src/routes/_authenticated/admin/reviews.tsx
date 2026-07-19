import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/reviews")({
  head: () => ({ meta: [{ title: "Reviews — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Reviews">
      <AdminPlaceholder title="Reviews" description="Moderation queue with approve, reject and feature." />
    </AdminShell>
  ),
});
