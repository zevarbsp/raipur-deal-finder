import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { VerticalMerchantsAdmin } from "@/components/admin/VerticalMerchantsAdmin";

const TITLE = "Events";

export const Route = createFileRoute("/_authenticated/admin/verticals/events")({
  head: () => ({ meta: [{ title: TITLE + " — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title={TITLE}>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">{TITLE}</h1>
        <p className="text-sm text-muted-foreground">Manage every events merchant: bulk approve, reject, verify, feature, delete, export CSV.</p>
      </div>
      <VerticalMerchantsAdmin vertical="events" detailPathBase="/events" />
    </AdminShell>
  ),
});
