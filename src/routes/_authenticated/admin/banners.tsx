import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/banners")({
  head: () => ({ meta: [{ title: "Banners — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Banners">
      <AdminPlaceholder title="Banners" description="Scheduled promotional banners with placement targeting." />
    </AdminShell>
  ),
});
