import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Trash2, Image as ImageIcon } from "lucide-react";
import { listMediaAssets, deleteMediaAsset } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/media")({
  head: () => ({ meta: [{ title: "Media Library — Admin" }, { name: "robots", content: "noindex" }] }),
  component: MediaPage,
});

function MediaPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listMediaAssets);
  const deleteFn = useServerFn(deleteMediaAsset);
  const q = useQuery({ queryKey: ["admin","media"], queryFn: () => listFn() });

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin","media"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  return (
    <AdminShell title="Media Library">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Media Library</h1>
        <p className="text-sm text-muted-foreground">All uploads across merchant-media and vendor-docs buckets.</p>
      </div>
      {q.isLoading && <div className="text-sm text-muted-foreground p-8 text-center">Loading…</div>}
      {!q.isLoading && (q.data ?? []).length === 0 && (
        <EmptyState icon={<ImageIcon className="size-5" />} title="No media yet" description="Assets uploaded via vendor onboarding or content editors will appear here." />
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {(q.data ?? []).map((m: any) => (
          <div key={m.id} className="group relative rounded-lg border border-border bg-background overflow-hidden">
            <div className="aspect-square bg-muted grid place-items-center">
              {m.url ? (
                <img src={m.url} alt={m.alt ?? ""} loading="lazy" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="size-6 text-muted-foreground" />
              )}
            </div>
            <div className="p-2">
              <p className="text-xs truncate">{m.path?.split("/").pop() ?? m.id}</p>
              <p className="text-[10px] text-muted-foreground truncate">{m.bucket}{m.width ? ` · ${m.width}×${m.height}` : ""}</p>
            </div>
            <button
              onClick={() => { if (confirm("Delete asset? File in storage will remain.")) del.mutate(m.id); }}
              className="absolute top-1.5 right-1.5 p-1 rounded bg-background/80 text-destructive opacity-0 group-hover:opacity-100 transition"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
