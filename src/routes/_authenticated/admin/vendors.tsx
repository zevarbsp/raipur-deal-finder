import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { DataTable } from "@/components/admin/DataTable";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { listVendors, setMerchantVerified } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/vendors")({
  head: () => ({ meta: [{ title: "Vendors — Admin" }, { name: "robots", content: "noindex" }] }),
  component: VendorsPage,
});

function VendorsPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listVendors);
  const verifyFn = useServerFn(setMerchantVerified);
  const q = useQuery({ queryKey: ["admin","vendors"], queryFn: () => listFn() });

  const verify = useMutation({
    mutationFn: ({ id, verified }: { id: string; verified: boolean }) => verifyFn({ data: { id, verified } }),
    onSuccess: () => { toast.success("Updated"); qc.invalidateQueries({ queryKey: ["admin","vendors"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const columns: any[] = [
    { accessorKey: "name", header: "Vendor", cell: ({ row }: any) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.original.name}</span>
        <span className="text-xs text-muted-foreground capitalize">{row.original.vertical}</span>
      </div>
    )},
    { accessorKey: "status", header: "Status", cell: ({ row }: any) => (
      <Badge variant="secondary" className="capitalize">{row.original.status}</Badge>
    )},
    { id: "plan", header: "Plan", cell: ({ row }: any) => row.original.plan?.name ?? "Free" },
    { accessorKey: "plan_expires_at", header: "Expires", cell: ({ row }: any) =>
      row.original.plan_expires_at
        ? <span className="text-xs">{new Date(row.original.plan_expires_at).toLocaleDateString()}</span>
        : <span className="text-xs text-muted-foreground">—</span> },
    { accessorKey: "is_verified", header: "Verified", cell: ({ row }: any) =>
      row.original.is_verified
        ? <Badge className="bg-blue-500/15 text-blue-600">✓ Verified</Badge>
        : <Badge variant="outline">Not verified</Badge> },
    { accessorKey: "rating_avg", header: "★", cell: ({ row }: any) =>
      `${Number(row.original.rating_avg).toFixed(1)} (${row.original.rating_count})` },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <button
        onClick={() => verify.mutate({ id: row.original.id, verified: !row.original.is_verified })}
        className="p-1.5 rounded hover:bg-accent"
        title={row.original.is_verified ? "Unverify" : "Verify"}
      >
        {row.original.is_verified ? <ShieldOff className="size-4" /> : <ShieldCheck className="size-4" />}
      </button>
    )},
  ];

  return (
    <AdminShell title="Vendors">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Vendors</h1>
        <p className="text-sm text-muted-foreground">Owner-claimed merchants, subscription tier & verification.</p>
      </div>
      <DataTable data={q.data ?? []} columns={columns} loading={q.isLoading}
        searchPlaceholder="Search vendors…" getRowId={(r: any) => r.id} />
    </AdminShell>
  );
}