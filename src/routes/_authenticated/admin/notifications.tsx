import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Notifications">
      <AdminPlaceholder title="Notifications" description="Push, Email, SMS, WhatsApp composer with audiences." />
    </AdminShell>
  ),
});
