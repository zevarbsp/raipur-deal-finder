import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { DataTable } from "@/components/admin/DataTable";
import { EntityDrawer } from "@/components/admin/EntityDrawer";
import { Badge } from "@/components/ui/badge";
import { listUsers, assignRole, ADMIN_ROLE_OPTIONS } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/users")({
  head: () => ({ meta: [{ title: "Users & Roles — Admin" }, { name: "robots", content: "noindex" }] }),
  component: UsersPage,
});

function UsersPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listUsers);
  const assignFn = useServerFn(assignRole);
  const q = useQuery({ queryKey: ["admin","users"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);

  const toggle = useMutation({
    mutationFn: ({ userId, role, grant }: { userId: string; role: string; grant: boolean }) =>
      assignFn({ data: { userId, role, grant } }),
    onSuccess: () => { toast.success("Role updated"); qc.invalidateQueries({ queryKey: ["admin","users"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const columns: any[] = [
    { accessorKey: "full_name", header: "Name", cell: ({ row }: any) => (
      <div className="flex items-center gap-2">
        {row.original.avatar_url
          ? <img src={row.original.avatar_url} alt="" className="size-7 rounded-full object-cover" />
          : <div className="size-7 rounded-full bg-muted grid place-items-center text-xs">{(row.original.full_name ?? "?")[0]}</div>}
        <span className="font-medium">{row.original.full_name ?? "Unnamed"}</span>
      </div>
    )},
    { accessorKey: "phone", header: "Phone" },
    { accessorKey: "city", header: "City" },
    { id: "roles", header: "Roles", cell: ({ row }: any) => (
      <div className="flex flex-wrap gap-1">
        {(row.original.roles ?? []).map((r: string) => (
          <Badge key={r} variant="secondary" className="text-[10px]">{r}</Badge>
        ))}
      </div>
    )},
    { accessorKey: "created_at", header: "Joined", cell: ({ row }: any) =>
      <span className="text-xs text-muted-foreground">{new Date(row.original.created_at).toLocaleDateString()}</span> },
  ];

  return (
    <AdminShell title="Users & Roles">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Users & Roles</h1>
        <p className="text-sm text-muted-foreground">Directory of every registered account and their permissions.</p>
      </div>
      <DataTable data={q.data ?? []} columns={columns} loading={q.isLoading}
        searchPlaceholder="Search users…"
        onRowClick={(row: any) => setEditing({ ...row })}
        getRowId={(r: any) => r.id} />

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)}
        title={editing?.full_name ?? "User"} description="Grant or revoke roles.">
        {editing && (
          <div className="grid gap-2 py-4">
            {ADMIN_ROLE_OPTIONS.map((role) => {
              const has = editing.roles?.includes(role);
              return (
                <label key={role} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
                  <span className="font-mono text-xs">{role}</span>
                  <input type="checkbox" checked={!!has}
                    onChange={(e) => {
                      toggle.mutate({ userId: editing.id, role, grant: e.target.checked });
                      const next = e.target.checked
                        ? Array.from(new Set([...(editing.roles ?? []), role]))
                        : (editing.roles ?? []).filter((r: string) => r !== role);
                      setEditing({ ...editing, roles: next });
                    }} />
                </label>
              );
            })}
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}