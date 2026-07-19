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
import { Plus, Trash2 } from "lucide-react";
import { listAreas, upsertArea, deleteArea } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/areas")({
  head: () => ({ meta: [{ title: "Areas — Admin" }, { name: "robots", content: "noindex" }] }),
  component: AreasPage,
});

function AreasPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listAreas);
  const upsertFn = useServerFn(upsertArea);
  const deleteFn = useServerFn(deleteArea);
  const q = useQuery({ queryKey: ["admin","areas"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin","areas"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await upsertFn({ data: {
        id: editing.id, city: editing.city, slug: editing.slug, name: editing.name,
        sort_order: Number(editing.sort_order) || 0,
        is_active: !!editing.is_active,
      } });
      toast.success("Saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin","areas"] });
    } catch (e: any) { toast.error(e.message ?? "Save failed"); }
    finally { setSaving(false); }
  };

  const columns: any[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }: any) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: "city", header: "City" },
    { accessorKey: "slug", header: "Slug", cell: ({ row }: any) => <code className="text-xs text-muted-foreground">{row.original.slug}</code> },
    { accessorKey: "sort_order", header: "Order" },
    { accessorKey: "is_active", header: "Active", cell: ({ row }: any) => row.original.is_active ? "✓" : "—" },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete area?")) del.mutate(row.original.id); }} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
        <Trash2 className="size-4" />
      </button>
    )},
  ];

  return (
    <AdminShell title="Areas">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Areas</h1>
          <p className="text-sm text-muted-foreground">Neighbourhoods and localities per city.</p>
        </div>
        <Button onClick={() => setEditing({ city: "Raipur", sort_order: 0, is_active: true })}>
          <Plus className="size-4 mr-1" /> New
        </Button>
      </div>
      <DataTable data={q.data ?? []} columns={columns} loading={q.isLoading}
        searchPlaceholder="Search areas…"
        onRowClick={(row: any) => setEditing({ ...row })}
        getRowId={(r: any) => r.id} />

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)}
        title={editing?.id ? "Edit area" : "New area"} onSubmit={save} submitting={saving}>
        {editing && (
          <div className="grid gap-4 py-4">
            <div className="grid gap-1.5"><Label>City</Label>
              <Input value={editing.city ?? ""} onChange={(e) => setEditing({ ...editing, city: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label>Name</Label>
              <Input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label>Slug</Label>
              <Input value={editing.slug ?? ""} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label>Sort order</Label>
              <Input type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!editing.is_active}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} /> Active
            </label>
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}