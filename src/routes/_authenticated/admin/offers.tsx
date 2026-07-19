import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/offers")({
  head: () => ({ meta: [{ title: "Offers — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Offers">
      <AdminPlaceholder title="Offers" description="Deals and promotions with homepage placement." />
    </AdminShell>
  ),
});
