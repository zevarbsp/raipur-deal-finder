import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { VerticalMerchantsAdmin } from "@/components/admin/VerticalMerchantsAdmin";

export const Route = createFileRoute("/_authenticated/admin/verticals/restaurants")({
  head: () => ({ meta: [{ title: "Restaurants — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Restaurants">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Restaurants</h1>
        <p className="text-sm text-muted-foreground">All restaurant merchants with bulk moderation, verify, feature, delete.</p>
      </div>
      <VerticalMerchantsAdmin vertical="restaurants" detailPathBase="/restaurants" />
    </AdminShell>
  ),
});
