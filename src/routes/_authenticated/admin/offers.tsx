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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Star } from "lucide-react";
import { listOffers, upsertOffer, deleteOffer } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/offers")({
  head: () => ({ meta: [{ title: "Offers — Admin" }, { name: "robots", content: "noindex" }] }),
  component: OffersPage,
});

function OffersPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listOffers);
  const upsertFn = useServerFn(upsertOffer);
  const deleteFn = useServerFn(deleteOffer);
  const q = useQuery({ queryKey: ["admin", "offers"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["admin", "offers"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await upsertFn({
        data: {
          id: editing.id,
          merchant_id: editing.merchant_id || null,
          title: editing.title,
          description: editing.description || null,
          discount: editing.discount || null,
          terms: editing.terms || null,
          image_url: editing.image_url || null,
          starts_at: editing.starts_at || null,
          ends_at: editing.ends_at || null,
          featured: !!editing.featured,
          enabled: !!editing.enabled,
        },
      });
      toast.success("Saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "offers"] });
    } catch (e: any) {
      toast.error(e.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const columns: any[] = [
    {
      accessorKey: "title",
      header: "Offer",
      cell: ({ row }: any) => (
        <div className="flex items-center gap-2">
          {row.original.image_url && (
            <img src={row.original.image_url} alt="" className="size-8 rounded object-cover" />
          )}
          <div className="min-w-0">
            <p className="font-medium truncate flex items-center gap-1.5">
              {row.original.featured && <Star className="size-3.5 fill-amber-500 text-amber-500" />}
              {row.original.title}
            </p>
            {row.original.merchant?.name && (
              <p className="text-xs text-muted-foreground truncate">{row.original.merchant.name}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "discount",
      header: "Discount",
      cell: ({ row }: any) => row.original.discount ?? "—",
    },
    {
      accessorKey: "ends_at",
      header: "Ends",
      cell: ({ row }: any) =>
        row.original.ends_at ? new Date(row.original.ends_at).toLocaleDateString() : "—",
    },
    {
      accessorKey: "enabled",
      header: "Status",
      cell: ({ row }: any) =>
        row.original.enabled ? (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Live</Badge>
        ) : (
          <Badge variant="outline">Off</Badge>
        ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }: any) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (confirm("Delete offer?")) del.mutate(row.original.id);
          }}
          className="p-1.5 rounded hover:bg-destructive/10 text-destructive"
        >
          <Trash2 className="size-4" />
        </button>
      ),
    },
  ];

  return (
    <AdminShell title="Offers">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Offers</h1>
          <p className="text-sm text-muted-foreground">
            Deals & promotions surfaced across the app.
          </p>
        </div>
        <Button onClick={() => setEditing({ enabled: true, featured: false })}>
          <Plus className="size-4 mr-1" /> New offer
        </Button>
      </div>
      <DataTable
        data={q.data ?? []}
        columns={columns}
        loading={q.isLoading}
        searchPlaceholder="Search offers…"
        onRowClick={(row: any) => setEditing({ ...row })}
        getRowId={(r: any) => r.id}
      />

      <EntityDrawer
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        wide
        title={editing?.id ? "Edit offer" : "New offer"}
        onSubmit={save}
        submitting={saving}
      >
        {editing && (
          <div className="grid gap-4 py-4">
            <F label="Title">
              <Input
                value={editing.title ?? ""}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </F>
            <F label="Description">
              <Textarea
                rows={3}
                value={editing.description ?? ""}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </F>
            <div className="grid grid-cols-2 gap-3">
              <F label="Discount label">
                <Input
                  value={editing.discount ?? ""}
                  onChange={(e) => setEditing({ ...editing, discount: e.target.value })}
                  placeholder="e.g. 30% OFF"
                />
              </F>
              <F label="Merchant ID (optional)">
                <Input
                  value={editing.merchant_id ?? ""}
                  onChange={(e) => setEditing({ ...editing, merchant_id: e.target.value })}
                  placeholder="uuid"
                />
              </F>
            </div>
            <F label="Image URL">
              <Input
                value={editing.image_url ?? ""}
                onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
              />
            </F>
            <F label="Terms">
              <Textarea
                rows={2}
                value={editing.terms ?? ""}
                onChange={(e) => setEditing({ ...editing, terms: e.target.value })}
              />
            </F>
            <div className="grid grid-cols-2 gap-3">
              <F label="Starts at">
                <Input
                  type="datetime-local"
                  value={editing.starts_at?.slice(0, 16) ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      starts_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                />
              </F>
              <F label="Ends at">
                <Input
                  type="datetime-local"
                  value={editing.ends_at?.slice(0, 16) ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      ends_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                />
              </F>
            </div>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={!!editing.enabled}
                  onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                />{" "}
                Enabled
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={!!editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                />{" "}
                Featured
              </label>
            </div>
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
