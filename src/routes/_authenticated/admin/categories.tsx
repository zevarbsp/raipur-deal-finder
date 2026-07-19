import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { DataTable } from "@/components/admin/DataTable";
import { EntityDrawer } from "@/components/admin/EntityDrawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { listCategories, upsertCategory, deleteCategory } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/categories")({
  head: () => ({ meta: [{ title: "Categories — Admin" }, { name: "robots", content: "noindex" }] }),
  component: CategoriesPage,
});

const VERTICALS = ["shops","restaurants","services","property","rentals","marketplace","jobs","events"];

function CategoriesPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listCategories);
  const upsertFn = useServerFn(upsertCategory);
  const deleteFn = useServerFn(deleteCategory);
  const q = useQuery({ queryKey: ["admin", "categories"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin","categories"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await upsertFn({ data: {
        id: editing.id, vertical: editing.vertical, slug: editing.slug,
        name: editing.name, icon: editing.icon,
        sort_order: Number(editing.sort_order) || 0,
        is_active: !!editing.is_active,
      } });
      toast.success("Saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin","categories"] });
    } catch (e: any) { toast.error(e.message ?? "Save failed"); }
    finally { setSaving(false); }
  };

  const columns: any[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }: any) => (
      <div className="flex items-center gap-2">
        {row.original.icon && <span>{row.original.icon}</span>}
        <span className="font-medium">{row.original.name}</span>
      </div>
    )},
    { accessorKey: "slug", header: "Slug", cell: ({ row }: any) => <code className="text-xs text-muted-foreground">{row.original.slug}</code> },
    { accessorKey: "vertical", header: "Vertical", cell: ({ row }: any) => <Badge variant="secondary" className="capitalize">{row.original.vertical}</Badge> },
    { accessorKey: "sort_order", header: "Order" },
    { accessorKey: "is_active", header: "Active", cell: ({ row }: any) => row.original.is_active ? "✓" : "—" },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete category?")) del.mutate(row.original.id); }} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
        <Trash2 className="size-4" />
      </button>
    )},
  ];

  return (
    <AdminShell title="Categories">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground">Global taxonomy across all verticals.</p>
        </div>
        <Button onClick={() => setEditing({ vertical: "shops", sort_order: 0, is_active: true })}>
          <Plus className="size-4 mr-1" /> New
        </Button>
      </div>
      <DataTable data={q.data ?? []} columns={columns} loading={q.isLoading}
        searchPlaceholder="Search categories…"
        onRowClick={(row: any) => setEditing({ ...row })}
        getRowId={(r: any) => r.id} />

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)}
        title={editing?.id ? "Edit category" : "New category"}
        onSubmit={save} submitting={saving}>
        {editing && (
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Vertical</Label>
                <Select value={editing.vertical} onValueChange={(v) => setEditing({ ...editing, vertical: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {VERTICALS.map((v) => <SelectItem key={v} value={v} className="capitalize">{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Sort order</Label>
                <Input type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>Name</Label>
              <Input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>Slug</Label>
              <Input value={editing.slug ?? ""} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>Icon (emoji or lucide name)</Label>
              <Input value={editing.icon ?? ""} onChange={(e) => setEditing({ ...editing, icon: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!editing.is_active}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} />
              Active
            </label>
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}