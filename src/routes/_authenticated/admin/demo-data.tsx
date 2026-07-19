import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/demo-data")({
  head: () => ({ meta: [{ title: "Demo Data — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Demo Data">
      <AdminPlaceholder title="Demo Data" description="Generate, reset and delete demo records." />
    </AdminShell>
  ),
});
