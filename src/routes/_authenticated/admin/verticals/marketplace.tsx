import { createFileRoute } from "@tanstack/react-router";
import { CommerceSellerPanel } from "@/components/commerce/CommerceSellerPanel";
import { AdminShell } from "@/components/admin/AdminShell";
import { VerticalMerchantsAdmin } from "@/components/admin/VerticalMerchantsAdmin";

const TITLE = "Marketplace";

export const Route = createFileRoute("/_authenticated/admin/verticals/marketplace")({
  head: () => ({ meta: [{ title: TITLE + " — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title={TITLE}>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">{TITLE}</h1>
        <p className="text-sm text-muted-foreground">Manage every marketplace merchant: bulk approve, reject, verify, feature, delete, export CSV.</p>
      </div>
      <CommerceSellerPanel />
      <VerticalMerchantsAdmin vertical="marketplace" detailPathBase="/marketplace" />
    </AdminShell>
  ),
});
