import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { DataTable } from "@/components/admin/DataTable";
import { Badge } from "@/components/ui/badge";
import { Check, Trash2, X } from "lucide-react";
import { listReviews, moderateReview, deleteReview } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/reviews")({
  head: () => ({ meta: [{ title: "Reviews — Admin" }, { name: "robots", content: "noindex" }] }),
  component: ReviewsPage,
});

function ReviewsPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listReviews);
  const modFn = useServerFn(moderateReview);
  const delFn = useServerFn(deleteReview);
  const q = useQuery({ queryKey: ["admin","reviews"], queryFn: () => listFn() });

  const mod = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => modFn({ data: { id, approve } }),
    onSuccess: () => { toast.success("Updated"); qc.invalidateQueries({ queryKey: ["admin","reviews"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });
  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin","reviews"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const columns: any[] = [
    { accessorKey: "merchant", header: "Business", cell: ({ row }: any) => (
      <span className="font-medium">{row.original.merchant?.name ?? "—"}</span>
    )},
    { accessorKey: "rating", header: "★", cell: ({ row }: any) => (
      <Badge variant="secondary">{row.original.rating}★</Badge>
    )},
    { accessorKey: "body", header: "Review", cell: ({ row }: any) => (
      <p className="max-w-md truncate text-sm">{row.original.body}</p>
    )},
    { accessorKey: "is_approved", header: "Status", cell: ({ row }: any) => (
      row.original.is_approved
        ? <Badge className="bg-emerald-500/15 text-emerald-600">Approved</Badge>
        : <Badge className="bg-amber-500/15 text-amber-600">Pending</Badge>
    )},
    { accessorKey: "created_at", header: "Submitted", cell: ({ row }: any) =>
      <span className="text-xs text-muted-foreground">{new Date(row.original.created_at).toLocaleDateString()}</span> },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <div className="flex justify-end gap-1">
        {!row.original.is_approved && (
          <button title="Approve" onClick={() => mod.mutate({ id: row.original.id, approve: true })}
            className="p-1.5 rounded hover:bg-emerald-500/10 text-emerald-600"><Check className="size-4" /></button>
        )}
        {row.original.is_approved && (
          <button title="Unapprove" onClick={() => mod.mutate({ id: row.original.id, approve: false })}
            className="p-1.5 rounded hover:bg-amber-500/10 text-amber-600"><X className="size-4" /></button>
        )}
        <button title="Delete" onClick={() => { if (confirm("Delete review?")) del.mutate(row.original.id); }}
          className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 className="size-4" /></button>
      </div>
    )},
  ];

  return (
    <AdminShell title="Reviews">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Reviews</h1>
        <p className="text-sm text-muted-foreground">Approve, reject, or remove customer reviews.</p>
      </div>
      <DataTable data={q.data ?? []} columns={columns} loading={q.isLoading}
        searchPlaceholder="Search reviews…" getRowId={(r: any) => r.id} />
    </AdminShell>
  );
}