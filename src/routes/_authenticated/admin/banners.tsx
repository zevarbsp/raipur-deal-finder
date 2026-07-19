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
import { listBanners, upsertBanner, deleteBanner } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/banners")({
  head: () => ({ meta: [{ title: "Banners — Admin" }, { name: "robots", content: "noindex" }] }),
  component: BannersPage,
});

function BannersPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listBanners);
  const upsertFn = useServerFn(upsertBanner);
  const deleteFn = useServerFn(deleteBanner);
  const q = useQuery({ queryKey: ["admin","banners"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin","banners"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await upsertFn({ data: {
        id: editing.id, title: editing.title, subtitle: editing.subtitle || null,
        image_url: editing.image_url || null, cta_label: editing.cta_label || null,
        target_url: editing.target_url || null, placement: editing.placement,
        start_at: editing.start_at || null, end_at: editing.end_at || null,
        position: Number(editing.position) || 0, enabled: !!editing.enabled,
      }});
      toast.success("Saved"); setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin","banners"] });
    } catch (e: any) { toast.error(e.message ?? "Save failed"); }
    finally { setSaving(false); }
  };

  const columns: any[] = [
    { accessorKey: "title", header: "Title", cell: ({ row }: any) => (
      <div className="flex items-center gap-2">
        {row.original.image_url && <img src={row.original.image_url} alt="" className="size-8 rounded object-cover" />}
        <div className="min-w-0">
          <p className="font-medium truncate">{row.original.title}</p>
          {row.original.subtitle && <p className="text-xs text-muted-foreground truncate">{row.original.subtitle}</p>}
        </div>
      </div>
    )},
    { accessorKey: "placement", header: "Placement", cell: ({ row }: any) => <Badge variant="secondary">{row.original.placement}</Badge> },
    { accessorKey: "position", header: "Order" },
    { accessorKey: "enabled", header: "Status", cell: ({ row }: any) => row.original.enabled
      ? <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Live</Badge>
      : <Badge variant="outline">Off</Badge> },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete banner?")) del.mutate(row.original.id); }} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
        <Trash2 className="size-4" />
      </button>
    )},
  ];

  return (
    <AdminShell title="Banners">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Banners</h1>
          <p className="text-sm text-muted-foreground">Scheduled promotional banners across placements.</p>
        </div>
        <Button onClick={() => setEditing({ placement: "home_top", position: 0, enabled: true })}>
          <Plus className="size-4 mr-1" /> New
        </Button>
      </div>
      <DataTable data={q.data ?? []} columns={columns} loading={q.isLoading}
        searchPlaceholder="Search banners…" onRowClick={(row: any) => setEditing({ ...row })}
        getRowId={(r: any) => r.id} />

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)} wide
        title={editing?.id ? "Edit banner" : "New banner"} onSubmit={save} submitting={saving}>
        {editing && (
          <div className="grid gap-4 py-4">
            <F label="Title"><Input value={editing.title ?? ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></F>
            <F label="Subtitle"><Input value={editing.subtitle ?? ""} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} /></F>
            <F label="Image URL"><Input value={editing.image_url ?? ""} onChange={(e) => setEditing({ ...editing, image_url: e.target.value })} /></F>
            <div className="grid grid-cols-2 gap-3">
              <F label="CTA label"><Input value={editing.cta_label ?? ""} onChange={(e) => setEditing({ ...editing, cta_label: e.target.value })} /></F>
              <F label="Target URL"><Input value={editing.target_url ?? ""} onChange={(e) => setEditing({ ...editing, target_url: e.target.value })} /></F>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <F label="Placement"><Input value={editing.placement ?? ""} onChange={(e) => setEditing({ ...editing, placement: e.target.value })} placeholder="home_top" /></F>
              <F label="Position"><Input type="number" value={editing.position ?? 0} onChange={(e) => setEditing({ ...editing, position: e.target.value })} /></F>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <F label="Start at"><Input type="datetime-local" value={editing.start_at?.slice(0,16) ?? ""} onChange={(e) => setEditing({ ...editing, start_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></F>
              <F label="End at"><Input type="datetime-local" value={editing.end_at?.slice(0,16) ?? ""} onChange={(e) => setEditing({ ...editing, end_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></F>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!editing.enabled} onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })} /> Enabled
            </label>
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1.5"><Label>{label}</Label>{children}</div>;
}