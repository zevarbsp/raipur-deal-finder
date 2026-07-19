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
import { Plus, Trash2, Shuffle } from "lucide-react";
import { listCoupons, upsertCoupon, deleteCoupon } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/coupons")({
  head: () => ({ meta: [{ title: "Coupons — Admin" }, { name: "robots", content: "noindex" }] }),
  component: CouponsPage,
});

function randomCode(len = 8) {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

function CouponsPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listCoupons);
  const upsertFn = useServerFn(upsertCoupon);
  const deleteFn = useServerFn(deleteCoupon);
  const q = useQuery({ queryKey: ["admin", "coupons"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["admin", "coupons"] });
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
          code: editing.code,
          discount_type: editing.discount_type,
          discount_value: Number(editing.discount_value) || 0,
          min_order: editing.min_order ? Number(editing.min_order) : null,
          usage_limit: editing.usage_limit ? Number(editing.usage_limit) : null,
          starts_at: editing.starts_at || null,
          expires_at: editing.expires_at || null,
          enabled: !!editing.enabled,
        },
      });
      toast.success("Saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "coupons"] });
    } catch (e: any) {
      toast.error(e.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const columns: any[] = [
    {
      accessorKey: "code",
      header: "Code",
      cell: ({ row }: any) => <code className="font-mono text-sm">{row.original.code}</code>,
    },
    {
      id: "discount",
      header: "Discount",
      cell: ({ row }: any) =>
        row.original.discount_type === "percent"
          ? `${row.original.discount_value}%`
          : `₹${row.original.discount_value}`,
    },
    {
      id: "usage",
      header: "Usage",
      cell: ({ row }: any) =>
        `${row.original.used_count ?? 0}${row.original.usage_limit ? ` / ${row.original.usage_limit}` : ""}`,
    },
    {
      accessorKey: "expires_at",
      header: "Expires",
      cell: ({ row }: any) =>
        row.original.expires_at ? new Date(row.original.expires_at).toLocaleDateString() : "—",
    },
    {
      accessorKey: "enabled",
      header: "Status",
      cell: ({ row }: any) =>
        row.original.enabled ? (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Active</Badge>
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
            if (confirm("Delete coupon?")) del.mutate(row.original.id);
          }}
          className="p-1.5 rounded hover:bg-destructive/10 text-destructive"
        >
          <Trash2 className="size-4" />
        </button>
      ),
    },
  ];

  return (
    <AdminShell title="Coupons">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Coupons</h1>
          <p className="text-sm text-muted-foreground">
            Discount codes with usage limits and expiry.
          </p>
        </div>
        <Button
          onClick={() =>
            setEditing({
              code: randomCode(),
              discount_type: "percent",
              discount_value: 10,
              enabled: true,
            })
          }
        >
          <Plus className="size-4 mr-1" /> New coupon
        </Button>
      </div>
      <DataTable
        data={q.data ?? []}
        columns={columns}
        loading={q.isLoading}
        searchPlaceholder="Search coupons…"
        onRowClick={(row: any) => setEditing({ ...row })}
        getRowId={(r: any) => r.id}
      />

      <EntityDrawer
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        wide
        title={editing?.id ? "Edit coupon" : "New coupon"}
        onSubmit={save}
        submitting={saving}
      >
        {editing && (
          <div className="grid gap-4 py-4">
            <F label="Code">
              <div className="flex gap-2">
                <Input
                  value={editing.code ?? ""}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                  className="font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing({ ...editing, code: randomCode() })}
                >
                  <Shuffle className="size-4" />
                </Button>
              </div>
            </F>
            <div className="grid grid-cols-2 gap-3">
              <F label="Discount type">
                <select
                  className="h-9 rounded-md border bg-background px-2 text-sm"
                  value={editing.discount_type ?? "percent"}
                  onChange={(e) => setEditing({ ...editing, discount_type: e.target.value })}
                >
                  <option value="percent">Percent</option>
                  <option value="flat">Flat (₹)</option>
                </select>
              </F>
              <F label="Value">
                <Input
                  type="number"
                  value={editing.discount_value ?? 0}
                  onChange={(e) => setEditing({ ...editing, discount_value: e.target.value })}
                />
              </F>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <F label="Min order (₹)">
                <Input
                  type="number"
                  value={editing.min_order ?? ""}
                  onChange={(e) => setEditing({ ...editing, min_order: e.target.value })}
                />
              </F>
              <F label="Usage limit">
                <Input
                  type="number"
                  value={editing.usage_limit ?? ""}
                  onChange={(e) => setEditing({ ...editing, usage_limit: e.target.value })}
                />
              </F>
            </div>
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
              <F label="Expires at">
                <Input
                  type="datetime-local"
                  value={editing.expires_at?.slice(0, 16) ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      expires_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                />
              </F>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!editing.enabled}
                onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
              />{" "}
              Enabled
            </label>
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
