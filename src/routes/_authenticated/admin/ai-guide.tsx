import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPlaceholder } from "@/components/admin/KpiCard";

export const Route = createFileRoute("/_authenticated/admin/ai-guide")({
  head: () => ({ meta: [{ title: "AI Guide — Admin" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AdminShell title="AI Guide">
      <AdminPlaceholder title="AI Guide" description="Prompt versioning, intent mapping and conversation logs." />
    </AdminShell>
  ),
});
