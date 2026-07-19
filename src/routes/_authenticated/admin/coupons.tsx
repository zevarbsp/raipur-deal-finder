import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/coupons")({
  head: () => ({ meta: [{ title: "Coupons — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Coupons">
      <AdminPlaceholder title="Coupons" description="Discount codes with scope, usage limits and expiry." />
    </AdminShell>
  ),
});
