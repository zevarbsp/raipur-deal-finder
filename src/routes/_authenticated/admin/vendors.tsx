import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/vendors")({
  head: () => ({ meta: [{ title: "Vendors — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Vendors">
      <AdminPlaceholder title="Vendors" description="Vendor accounts, subscription tiers and permissions." />
    </AdminShell>
  ),
});
