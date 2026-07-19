import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/seo")({
  head: () => ({ meta: [{ title: "SEO — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="SEO">
      <AdminPlaceholder title="SEO" description="Meta overrides, JSON-LD, sitemap, redirects." />
    </AdminShell>
  ),
});
