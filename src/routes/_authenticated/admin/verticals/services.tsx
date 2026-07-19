import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { VerticalMerchantsAdmin } from "@/components/admin/VerticalMerchantsAdmin";

const TITLE = "Services";

export const Route = createFileRoute("/_authenticated/admin/verticals/services")({
  head: () => ({ meta: [{ title: TITLE + " — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title={TITLE}>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">{TITLE}</h1>
        <p className="text-sm text-muted-foreground">Manage every services merchant: bulk approve, reject, verify, feature, delete, export CSV.</p>
      </div>
      <VerticalMerchantsAdmin vertical="services" detailPathBase="/services" />
    </AdminShell>
  ),
});
