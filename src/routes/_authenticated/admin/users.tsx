import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/users")({
  head: () => ({ meta: [{ title: "Users & Roles — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Users & Roles">
      <AdminPlaceholder title="Users & Roles" description="User directory with role assignments." />
    </AdminShell>
  ),
});
