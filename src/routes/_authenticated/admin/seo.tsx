import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { DataTable } from "@/components/admin/DataTable";
import { EntityDrawer } from "@/components/admin/EntityDrawer";
import { PanelCard } from "@/components/admin/KpiCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { listRedirects, upsertRedirect, deleteRedirect } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/seo")({
  head: () => ({ meta: [{ title: "SEO — Admin" }, { name: "robots", content: "noindex" }] }),
  component: SeoPage,
});

function SeoPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listRedirects);
  const upsertFn = useServerFn(upsertRedirect);
  const delFn = useServerFn(deleteRedirect);

  const redirects = useQuery({ queryKey: ["admin", "redirects"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin", "redirects"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await upsertFn({ data: {
        id: editing.id, from_path: editing.from_path, to_path: editing.to_path,
        status_code: Number(editing.status_code) || 301, enabled: !!editing.enabled,
      }});
      toast.success("Saved"); setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "redirects"] });
    } catch (e: any) { toast.error(e.message ?? "Save failed"); }
    finally { setSaving(false); }
  };

  const cols: any[] = [
    { accessorKey: "from_path", header: "From", cell: ({ row }: any) => <code className="text-xs">{row.original.from_path}</code> },
    { accessorKey: "to_path", header: "To", cell: ({ row }: any) => <code className="text-xs">{row.original.to_path}</code> },
    { accessorKey: "status_code", header: "Code", cell: ({ row }: any) => <Badge variant="outline">{row.original.status_code}</Badge> },
    { accessorKey: "enabled", header: "Status", cell: ({ row }: any) => row.original.enabled
      ? <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">On</Badge>
      : <Badge variant="outline">Off</Badge> },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete redirect?")) del.mutate(row.original.id); }} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
        <Trash2 className="size-4" />
      </button>
    )},
  ];

  return (
    <AdminShell title="SEO">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">SEO</h1>
          <p className="text-sm text-muted-foreground">Redirects, sitemap and meta defaults.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <a href="/sitemap.xml" target="_blank" rel="noreferrer">
              <ExternalLink className="size-4 mr-1" /> Sitemap
            </a>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/admin/settings">Meta defaults</Link>
          </Button>
          <Button onClick={() => setEditing({ from_path: "/", to_path: "/", status_code: 301, enabled: true })}>
            <Plus className="size-4 mr-1" /> New redirect
          </Button>
        </div>
      </div>

      <PanelCard title="Redirects">
        <DataTable data={redirects.data ?? []} columns={cols} loading={redirects.isLoading}
          searchPlaceholder="Search paths…"
          onRowClick={(row: any) => setEditing({ ...row })} getRowId={(r: any) => r.id} />
      </PanelCard>

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)}
        title={editing?.id ? "Edit redirect" : "New redirect"} onSubmit={save} submitting={saving}>
        {editing && (
          <div className="grid gap-4 py-4">
            <F label="From path"><Input value={editing.from_path ?? ""} onChange={(e) => setEditing({ ...editing, from_path: e.target.value })} placeholder="/old-page" /></F>
            <F label="To path"><Input value={editing.to_path ?? ""} onChange={(e) => setEditing({ ...editing, to_path: e.target.value })} placeholder="/new-page" /></F>
            <div className="grid grid-cols-2 gap-3">
              <F label="Status code">
                <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={editing.status_code ?? 301}
                  onChange={(e) => setEditing({ ...editing, status_code: Number(e.target.value) })}>
                  <option value={301}>301 — Permanent</option>
                  <option value={302}>302 — Temporary</option>
                  <option value={307}>307 — Temporary (preserve method)</option>
                  <option value={308}>308 — Permanent (preserve method)</option>
                </select>
              </F>
              <label className="flex items-end gap-2 text-sm pb-2">
                <input type="checkbox" checked={!!editing.enabled} onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })} />
                Enabled
              </label>
            </div>
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1.5"><Label>{label}</Label>{children}</div>;
}
