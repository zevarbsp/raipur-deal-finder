import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { DataTable } from "@/components/admin/DataTable";
import { EntityDrawer } from "@/components/admin/EntityDrawer";
import { PanelCard } from "@/components/admin/KpiCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import {
  listAiPrompts, upsertAiPrompt, deleteAiPrompt, listAiConversationLogs,
} from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/ai-guide")({
  head: () => ({ meta: [{ title: "AI Guide — Admin" }, { name: "robots", content: "noindex" }] }),
  component: AiGuidePage,
});

function AiGuidePage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listAiPrompts);
  const upsertFn = useServerFn(upsertAiPrompt);
  const delFn = useServerFn(deleteAiPrompt);
  const logsFn = useServerFn(listAiConversationLogs);

  const prompts = useQuery({ queryKey: ["admin", "ai-prompts"], queryFn: () => listFn() });
  const logs = useQuery({ queryKey: ["admin", "ai-logs"], queryFn: () => logsFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin", "ai-prompts"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await upsertFn({ data: {
        id: editing.id, key: editing.key, version: Number(editing.version) || 1,
        content: editing.content, notes: editing.notes || null, active: !!editing.active,
      }});
      toast.success("Saved"); setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "ai-prompts"] });
    } catch (e: any) { toast.error(e.message ?? "Save failed"); }
    finally { setSaving(false); }
  };

  const promptCols: any[] = [
    { accessorKey: "key", header: "Key", cell: ({ row }: any) => (
      <div className="min-w-0">
        <p className="font-medium truncate">{row.original.key}</p>
        {row.original.notes && <p className="text-xs text-muted-foreground truncate">{row.original.notes}</p>}
      </div>
    )},
    { accessorKey: "version", header: "Version", cell: ({ row }: any) => `v${row.original.version}` },
    { accessorKey: "active", header: "Status", cell: ({ row }: any) => row.original.active
      ? <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Active</Badge>
      : <Badge variant="outline">Draft</Badge> },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete prompt?")) del.mutate(row.original.id); }} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
        <Trash2 className="size-4" />
      </button>
    )},
  ];

  const logCols: any[] = [
    { accessorKey: "created_at", header: "When", cell: ({ row }: any) => new Date(row.original.created_at).toLocaleString() },
    { accessorKey: "mode", header: "Mode", cell: ({ row }: any) => <Badge variant="secondary">{row.original.mode ?? "—"}</Badge> },
    { accessorKey: "query", header: "Query", cell: ({ row }: any) => <p className="max-w-md truncate text-sm">{row.original.query}</p> },
    { accessorKey: "latency_ms", header: "Latency", cell: ({ row }: any) => row.original.latency_ms ? `${row.original.latency_ms}ms` : "—" },
  ];

  return (
    <AdminShell title="AI Guide">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">AI Guide</h1>
          <p className="text-sm text-muted-foreground">Prompt versions and conversation logs for Raipur Guide.</p>
        </div>
        <Button onClick={() => setEditing({ key: "", version: 1, content: "", active: false })}>
          <Plus className="size-4 mr-1" /> New prompt
        </Button>
      </div>

      <div className="mb-6">
        <PanelCard title="Prompt versions">
          <DataTable data={prompts.data ?? []} columns={promptCols} loading={prompts.isLoading}
            searchPlaceholder="Search prompts…" onRowClick={(row: any) => setEditing({ ...row })}
            getRowId={(r: any) => r.id} />
        </PanelCard>
      </div>

      <PanelCard title="Recent conversations">
        <DataTable data={logs.data ?? []} columns={logCols} loading={logs.isLoading}
          searchPlaceholder="Search queries…" getRowId={(r: any) => r.id} />
      </PanelCard>

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)} wide
        title={editing?.id ? "Edit prompt" : "New prompt"} onSubmit={save} submitting={saving}>
        {editing && (
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              <F label="Key"><Input value={editing.key ?? ""} onChange={(e) => setEditing({ ...editing, key: e.target.value })} placeholder="guide.system" /></F>
              <F label="Version"><Input type="number" value={editing.version ?? 1} onChange={(e) => setEditing({ ...editing, version: e.target.value })} /></F>
            </div>
            <F label="Notes"><Input value={editing.notes ?? ""} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></F>
            <F label="Prompt content">
              <Textarea rows={16} value={editing.content ?? ""} onChange={(e) => setEditing({ ...editing, content: e.target.value })} />
            </F>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} />
              Set as active version (deactivates others with same key)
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
