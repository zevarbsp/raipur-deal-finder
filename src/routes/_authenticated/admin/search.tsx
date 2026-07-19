import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/search")({
  head: () => ({ meta: [{ title: "Search Manager — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="Search Manager">
      <AdminPlaceholder title="Search Manager" description="Synonyms, blocked terms and ranking boosts." />
    </AdminShell>
  ),
});
