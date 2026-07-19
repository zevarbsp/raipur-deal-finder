import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { DataTable } from "@/components/admin/DataTable";
import { EntityDrawer } from "@/components/admin/EntityDrawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import { listSavedViews, upsertSavedView, deleteSavedView } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/reports")({
  head: () => ({ meta: [{ title: "Reports — Admin" }, { name: "robots", content: "noindex" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listSavedViews);
  const upsertFn = useServerFn(upsertSavedView);
  const deleteFn = useServerFn(deleteSavedView);
  const q = useQuery({ queryKey: ["admin", "reports"], queryFn: () => listFn() });

  const [editing, setEditing] = useState<any | null>(null);
  const [filtersText, setFiltersText] = useState("{}");
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin", "reports"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const openEdit = (row: any | null) => {
    setEditing(row ?? { entity: "merchants", name: "", filters: {}, is_default: false });
    setFiltersText(JSON.stringify(row?.filters ?? {}, null, 2));
  };

  const save = async () => {
    if (!editing) return;
    let filters: any = {};
    try { filters = JSON.parse(filtersText || "{}"); }
    catch { toast.error("Filters must be valid JSON"); return; }
    setSaving(true);
    try {
      await upsertFn({ data: {
        id: editing.id, entity: editing.entity, name: editing.name,
        filters, is_default: !!editing.is_default,
      }});
      toast.success("Saved"); setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "reports"] });
    } catch (e: any) { toast.error(e.message ?? "Save failed"); }
    finally { setSaving(false); }
  };

  const columns: any[] = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "entity", header: "Entity", cell: ({ row }: any) => <Badge variant="secondary">{row.original.entity}</Badge> },
    { accessorKey: "is_default", header: "Default", cell: ({ row }: any) => row.original.is_default ? <Badge>Yes</Badge> : "—" },
    { accessorKey: "created_at", header: "Created", cell: ({ row }: any) => <span className="text-xs text-muted-foreground">{new Date(row.original.created_at).toLocaleDateString()}</span> },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete report?")) del.mutate(row.original.id); }}
        className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
        <Trash2 className="size-4" />
      </button>
    )},
  ];

  return (
    <AdminShell title="Reports">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
          <p className="text-sm text-muted-foreground">Saved filter views for merchants, listings and more.</p>
        </div>
        <Button onClick={() => openEdit(null)}><Plus className="size-4 mr-1" /> New report</Button>
      </div>
      <DataTable data={q.data ?? []} columns={columns} loading={q.isLoading}
        searchPlaceholder="Search reports…" onRowClick={openEdit} getRowId={(r: any) => r.id} />

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)} wide
        title={editing?.id ? "Edit report" : "New report"} onSubmit={save} submitting={saving}>
        {editing && (
          <div className="grid gap-4 py-4">
            <div className="grid gap-1.5"><Label>Name</Label>
              <Input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="grid gap-1.5"><Label>Entity</Label>
              <Input value={editing.entity ?? ""} onChange={(e) => setEditing({ ...editing, entity: e.target.value })}
                placeholder="merchants" />
            </div>
            <div className="grid gap-1.5"><Label>Filters (JSON)</Label>
              <textarea value={filtersText} onChange={(e) => setFiltersText(e.target.value)}
                className="min-h-40 rounded-md border border-input bg-background p-3 font-mono text-xs" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!editing.is_default}
                onChange={(e) => setEditing({ ...editing, is_default: e.target.checked })} /> Default view
            </label>
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}