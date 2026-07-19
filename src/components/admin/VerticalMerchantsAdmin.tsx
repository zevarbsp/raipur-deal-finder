import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DataTable } from "@/components/admin/DataTable";
import { EntityDrawer } from "@/components/admin/EntityDrawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  listMerchantsByVertical, updateMerchant, bulkUpdateMerchants,
  changeMerchantCategory, changeMerchantOwner, listCategories,
} from "@/lib/admin/content.functions";
import { Trash2, ExternalLink, CheckCircle2, XCircle, Star, ShieldCheck, Download } from "lucide-react";

function toCsv(rows: any[]): string {
  if (!rows.length) return "";
  const cols = ["id", "name", "slug", "status", "is_published", "is_verified", "city", "rating_avg", "rating_count", "created_at"];
  const esc = (v: any) => {
    if (v == null) return "";
    const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export function VerticalMerchantsAdmin({
  vertical,
  detailPathBase,
}: {
  vertical: string;
  detailPathBase?: string; // e.g. "/shops" — used for the public "view" link
}) {
  const qc = useQueryClient();
  const listFn = useServerFn(listMerchantsByVertical);
  const updateFn = useServerFn(updateMerchant);
  const bulkFn = useServerFn(bulkUpdateMerchants);
  const changeCatFn = useServerFn(changeMerchantCategory);
  const changeOwnerFn = useServerFn(changeMerchantOwner);
  const catsFn = useServerFn(listCategories);

  const q = useQuery({
    queryKey: ["admin", "vertical", vertical],
    queryFn: () => listFn({ data: { vertical } }),
  });
  const cats = useQuery({ queryKey: ["admin", "categories"], queryFn: () => catsFn() });

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const bulk = useMutation({
    mutationFn: (v: { ids: string[]; action: any }) => bulkFn({ data: v }),
    onSuccess: (r) => {
      toast.success(`Applied to ${r.count} record(s)`);
      qc.invalidateQueries({ queryKey: ["admin", "vertical", vertical] });
    },
    onError: (e: any) => toast.error(e.message ?? "Bulk action failed"),
  });

  const rows = (q.data ?? []).filter((r: any) =>
    statusFilter === "all" ? true : r.status === statusFilter,
  );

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
      if (editing._newCategoryId !== undefined && editing._newCategoryId !== editing.category_id) {
        await changeCatFn({ data: { id: editing.id, categoryId: editing._newCategoryId || null } });
      }
      if (editing._newOwnerId !== undefined && editing._newOwnerId !== editing.owner_user_id) {
        await changeOwnerFn({ data: { id: editing.id, ownerUserId: editing._newOwnerId || null } });
      }
      toast.success("Saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "vertical", vertical] });
    } catch (e: any) {
      toast.error(e.message ?? "Save failed");
    } finally { setSaving(false); }
  };

  const exportCsv = () => {
    const csv = toCsv(rows);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${vertical}-${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const columns: any[] = [
    { id: "select", header: ({ table }: any) => (
      <input type="checkbox" checked={table.getIsAllPageRowsSelected()}
        onChange={(e) => table.toggleAllPageRowsSelected(e.target.checked)} />
    ), cell: ({ row }: any) => (
      <input type="checkbox" checked={row.getIsSelected()} onClick={(e) => e.stopPropagation()}
        onChange={(e) => row.toggleSelected(e.target.checked)} />
    ), enableSorting: false },
    { accessorKey: "name", header: "Business", cell: ({ row }: any) => (
      <div className="flex items-center gap-2 min-w-0">
        {row.original.cover_image_url ? (
          <img src={row.original.cover_image_url} alt="" className="size-9 rounded object-cover shrink-0" />
        ) : <div className="size-9 rounded bg-muted shrink-0" />}
        <div className="min-w-0">
          <div className="font-medium truncate">{row.original.name}</div>
          <div className="text-xs text-muted-foreground truncate">
            {row.original.category?.name ?? "—"} · {row.original.area?.name ?? row.original.city}
          </div>
        </div>
      </div>
    )},
    { accessorKey: "status", header: "Status", cell: ({ row }: any) => (
      <span className="capitalize text-xs">{row.original.status}</span>
    )},
    { id: "flags", header: "Flags", cell: ({ row }: any) => (
      <div className="flex flex-wrap gap-1">
        {row.original.is_published && <Badge variant="outline" className="text-[10px]">Live</Badge>}
        {row.original.is_verified && <Badge className="bg-blue-500 text-[10px]">✓</Badge>}
        {row.original.facets?.featured && <Badge className="bg-amber-500 text-[10px]">★</Badge>}
        {row.original.is_demo && <Badge variant="outline" className="text-[10px]">Demo</Badge>}
      </div>
    )},
    { accessorKey: "rating_avg", header: "★", cell: ({ row }: any) =>
      `${Number(row.original.rating_avg).toFixed(1)} (${row.original.rating_count})` },
    { accessorKey: "created_at", header: "Created", cell: ({ row }: any) =>
      <span className="text-xs text-muted-foreground">{new Date(row.original.created_at).toLocaleDateString()}</span> },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        {detailPathBase && (
          <Link to={`${detailPathBase}/${row.original.slug}` as any} target="_blank" className="p-1.5 rounded hover:bg-accent">
            <ExternalLink className="size-4" />
          </Link>
        )}
      </div>
    )},
  ];

  return (
    <>
      <DataTable
        data={rows as any}
        columns={columns}
        loading={q.isLoading}
        searchKey={"name" as any}
        searchPlaceholder={`Search ${vertical}…`}
        onRowClick={(row: any) => setEditing({ ...row, _newCategoryId: row.category_id, _newOwnerId: row.owner_user_id })}
        getRowId={(r: any) => r.id}
        toolbar={
          <>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-[130px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {["pending","approved","rejected","suspended"].map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="size-4 mr-1" /> CSV
            </Button>
          </>
        }
        bulkActions={(selected) => {
          const ids = selected.map((s: any) => s.id);
          const call = (action: any) => bulk.mutate({ ids, action });
          return (
            <div className="flex gap-1">
              <Button size="sm" variant="outline" onClick={() => call("approve")}>
                <CheckCircle2 className="size-4 mr-1" /> Approve
              </Button>
              <Button size="sm" variant="outline" onClick={() => call("reject")}>
                <XCircle className="size-4 mr-1" /> Reject
              </Button>
              <Button size="sm" variant="outline" onClick={() => call("suspend")}>Suspend</Button>
              <Button size="sm" variant="outline" onClick={() => call("verify")}>
                <ShieldCheck className="size-4 mr-1" /> Verify
              </Button>
              <Button size="sm" variant="outline" onClick={() => call("feature")}>
                <Star className="size-4 mr-1" /> Feature
              </Button>
              <Button size="sm" variant="destructive"
                onClick={() => confirm(`Delete ${ids.length} record(s)?`) && call("delete")}>
                <Trash2 className="size-4 mr-1" /> Delete
              </Button>
            </div>
          );
        }}
      />

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)}
        title={editing?.name ?? "Edit"} description="Update details, moderate, reassign."
        wide onSubmit={save} submitting={saving}>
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
                <Label>Category</Label>
                <Select value={editing._newCategoryId ?? ""}
                  onValueChange={(v) => setEditing({ ...editing, _newCategoryId: v })}>
                  <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    {(cats.data ?? [])
                      .filter((c: any) => c.vertical === vertical)
                      .map((c: any) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>Owner user id (UUID)</Label>
              <Input value={editing._newOwnerId ?? ""} placeholder="Paste a user UUID or leave blank"
                onChange={(e) => setEditing({ ...editing, _newOwnerId: e.target.value })} />
            </div>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!editing.is_published}
                  onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })} />
                Published
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!editing.is_verified}
                  onChange={(e) => setEditing({ ...editing, is_verified: e.target.checked })} />
                Verified
              </label>
            </div>
          </div>
        )}
      </EntityDrawer>
    </>
  );
}