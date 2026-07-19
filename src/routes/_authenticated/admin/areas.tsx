import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/areas")({
  head: () => ({ meta: [{ title: "Areas — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Areas">
      <AdminPlaceholder title="Areas" description="Multi-city support with map picker and coverage radius." />
    </AdminShell>
  ),
});
