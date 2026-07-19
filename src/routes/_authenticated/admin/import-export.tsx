import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/import-export")({
  head: () => ({ meta: [{ title: "Import / Export — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Import / Export">
      <AdminPlaceholder title="Import / Export" description="Bulk import wizard with column mapping." />
    </AdminShell>
  ),
});
