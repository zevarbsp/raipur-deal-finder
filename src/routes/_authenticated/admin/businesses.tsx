import { createFileRoute, Link } from "@tanstack/react-router";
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
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listMerchants, updateMerchant, deleteMerchant } from "@/lib/admin/content.functions";
import { Trash2, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/businesses")({
  head: () => ({ meta: [{ title: "Businesses — Admin" }, { name: "robots", content: "noindex" }] }),
  component: BusinessesPage,
});

const STATUS_TONES: Record<string, string> = {
  approved: "bg-emerald-500/15 text-emerald-600",
  pending: "bg-amber-500/15 text-amber-600",
  rejected: "bg-red-500/15 text-red-600",
  suspended: "bg-zinc-500/15 text-zinc-600",
  draft: "bg-blue-500/15 text-blue-600",
};

function BusinessesPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listMerchants);
  const updateFn = useServerFn(updateMerchant);
  const deleteFn = useServerFn(deleteMerchant);
  const q = useQuery({ queryKey: ["admin", "merchants"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Business deleted");
      qc.invalidateQueries({ queryKey: ["admin", "merchants"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await updateFn({ data: {
        id: editing.id,
        name: editing.name,
        tagline: editing.tagline,
        status: editing.status,
        is_published: editing.is_published,
        is_verified: editing.is_verified,
      } });
      toast.success("Saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "merchants"] });
    } catch (e: any) {
      toast.error(e.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const columns: any[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }: any) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.original.name}</span>
        <span className="text-xs text-muted-foreground">{row.original.category?.name ?? "—"} · {row.original.area?.name ?? row.original.city}</span>
      </div>
    )},
    { accessorKey: "vertical", header: "Vertical", cell: ({ row }: any) => (
      <Badge variant="secondary" className="capitalize">{row.original.vertical}</Badge>
    )},
    { accessorKey: "status", header: "Status", cell: ({ row }: any) => (
      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs capitalize ${STATUS_TONES[row.original.status] ?? ""}`}>
        {row.original.status}
      </span>
    )},
    { id: "flags", header: "Flags", cell: ({ row }: any) => (
      <div className="flex gap-1">
        {row.original.is_published && <Badge variant="outline" className="text-[10px]">Live</Badge>}
        {row.original.is_verified && <Badge className="bg-blue-500 text-[10px]">✓</Badge>}
        {row.original.is_demo && <Badge variant="outline" className="text-[10px]">Demo</Badge>}
      </div>
    )},
    { accessorKey: "rating_avg", header: "★", cell: ({ row }: any) =>
      `${Number(row.original.rating_avg).toFixed(1)} (${row.original.rating_count})` },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <div className="flex justify-end gap-1">
        <Link to="/shops/$slug" params={{ slug: row.original.slug }} target="_blank" className="p-1.5 rounded hover:bg-accent">
          <ExternalLink className="size-4" />
        </Link>
        <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete this business?")) del.mutate(row.original.id); }} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
          <Trash2 className="size-4" />
        </button>
      </div>
    )},
  ];

  return (
    <AdminShell title="Businesses">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Businesses</h1>
        <p className="text-sm text-muted-foreground">Manage every merchant record across all verticals.</p>
      </div>
      <DataTable
        data={q.data ?? []}
        columns={columns}
        loading={q.isLoading}
        searchPlaceholder="Search businesses…"
        onRowClick={(row: any) => setEditing({ ...row })}
        getRowId={(r: any) => r.id}
      />

      <EntityDrawer
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        title={editing?.name ?? "Edit business"}
        description="Update details, moderate status, toggle visibility."
        wide
        onSubmit={save}
        submitting={saving}
      >
        {editing && (
          <div className="grid gap-4 py-4">
            <div className="grid gap-1.5">
              <Label>Name</Label>
              <Input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>Tagline</Label>
              <Textarea rows={2} value={editing.tagline ?? ""} onChange={(e) => setEditing({ ...editing, tagline: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Status</Label>
                <Select value={editing.status} onValueChange={(v) => setEditing({ ...editing, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["pending","approved","rejected","suspended"].map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Visibility</Label>
                <div className="flex flex-col gap-2 pt-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={editing.is_published}
                      onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })} />
                    Published
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={editing.is_verified}
                      onChange={(e) => setEditing({ ...editing, is_verified: e.target.checked })} />
                    Verified
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}