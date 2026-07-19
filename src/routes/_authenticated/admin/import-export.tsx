import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { PanelCard } from "@/components/admin/KpiCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";
import { listImportJobs, listExportJobs, exportEntityCsv } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/import-export")({
  head: () => ({ meta: [{ title: "Import / Export — Admin" }, { name: "robots", content: "noindex" }] }),
  component: ImportExportPage,
});

const ENTITIES = ["merchants", "listings", "reviews", "blog_posts", "categories", "areas", "offers", "coupons"] as const;

function ImportExportPage() {
  const qc = useQueryClient();
  const listImp = useServerFn(listImportJobs);
  const listExp = useServerFn(listExportJobs);
  const exp = useServerFn(exportEntityCsv);
  const imports = useQuery({ queryKey: ["admin", "import-jobs"], queryFn: () => listImp() });
  const exports = useQuery({ queryKey: ["admin", "export-jobs"], queryFn: () => listExp() });
  const [busy, setBusy] = useState<string | null>(null);

  const runExport = async (entity: (typeof ENTITIES)[number]) => {
    setBusy(entity);
    try {
      const { csv, filename, rows } = await exp({ data: { entity } });
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${rows} rows`);
      qc.invalidateQueries({ queryKey: ["admin", "export-jobs"] });
    } catch (e: any) { toast.error(e.message ?? "Export failed"); }
    finally { setBusy(null); }
  };

  const statusTone = (s: string) =>
    s === "completed" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
    : s === "failed" ? "bg-destructive/15 text-destructive"
    : "bg-muted text-muted-foreground";

  return (
    <AdminShell title="Import / Export">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Import / Export</h1>
        <p className="text-sm text-muted-foreground">Bulk download data as CSV. Import jobs are logged for audit.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard title="Export CSV">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ENTITIES.map((e) => (
              <Button key={e} variant="outline" size="sm" disabled={busy === e}
                onClick={() => runExport(e)}>
                <Download className="size-4 mr-1" />
                {busy === e ? "…" : e}
              </Button>
            ))}
          </div>
        </PanelCard>

        <PanelCard title="Recent exports">
          {exports.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p>
          : (exports.data?.length ?? 0) === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No exports yet.</p>
          : (
            <ul className="divide-y divide-border text-sm">
              {exports.data!.slice(0, 10).map((j: any) => (
                <li key={j.id} className="flex items-center justify-between py-2">
                  <span className="font-medium">{j.entity}</span>
                  <div className="flex items-center gap-2">
                    <Badge className={statusTone(j.status)}>{j.status}</Badge>
                    <span className="text-xs text-muted-foreground">{new Date(j.created_at).toLocaleString()}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </PanelCard>
      </div>

      <div className="mt-4">
        <PanelCard title="Recent imports">
          {imports.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p>
          : (imports.data?.length ?? 0) === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No import jobs yet.</p>
          : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-muted-foreground">
                  <tr><th className="pb-2 pr-3">Entity</th><th className="pb-2 pr-3">File</th><th className="pb-2 pr-3">Status</th><th className="pb-2 pr-3">Progress</th><th className="pb-2 pr-3">Created</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {imports.data!.map((j: any) => (
                    <tr key={j.id}>
                      <td className="py-2 pr-3">{j.entity}</td>
                      <td className="py-2 pr-3 text-xs">{j.filename ?? "—"}</td>
                      <td className="py-2 pr-3"><Badge className={statusTone(j.status)}>{j.status}</Badge></td>
                      <td className="py-2 pr-3 tabular-nums">{j.processed ?? 0} / {j.total ?? 0}</td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">{new Date(j.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PanelCard>
      </div>
    </AdminShell>
  );
}