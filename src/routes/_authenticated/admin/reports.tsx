import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/reports")({
  head: () => ({ meta: [{ title: "Reports — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Reports">
      <AdminPlaceholder title="Reports" description="CSV, Excel and JSON exports." />
    </AdminShell>
  ),
});
