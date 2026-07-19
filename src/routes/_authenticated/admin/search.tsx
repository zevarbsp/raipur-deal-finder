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
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import {
  listSynonyms, upsertSynonym, deleteSynonym,
  listBlockedTerms, addBlockedTerm, deleteBlockedTerm,
  listPopularSearches,
} from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/search")({
  head: () => ({ meta: [{ title: "Search Manager — Admin" }, { name: "robots", content: "noindex" }] }),
  component: SearchManagerPage,
});

function SearchManagerPage() {
  const qc = useQueryClient();
  const synFn = useServerFn(listSynonyms);
  const upsertSynFn = useServerFn(upsertSynonym);
  const delSynFn = useServerFn(deleteSynonym);
  const blockedFn = useServerFn(listBlockedTerms);
  const addBlockFn = useServerFn(addBlockedTerm);
  const delBlockFn = useServerFn(deleteBlockedTerm);
  const popFn = useServerFn(listPopularSearches);

  const synonyms = useQuery({ queryKey: ["admin", "synonyms"], queryFn: () => synFn() });
  const blocked = useQuery({ queryKey: ["admin", "blocked"], queryFn: () => blockedFn() });
  const popular = useQuery({ queryKey: ["admin", "popular"], queryFn: () => popFn() });

  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [newTerm, setNewTerm] = useState("");

  const delSyn = useMutation({
    mutationFn: (id: string) => delSynFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin", "synonyms"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });
  const delBlock = useMutation({
    mutationFn: (id: string) => delBlockFn({ data: { id } }),
    onSuccess: () => { toast.success("Removed"); qc.invalidateQueries({ queryKey: ["admin", "blocked"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });
  const addBlock = useMutation({
    mutationFn: (term: string) => addBlockFn({ data: { term } }),
    onSuccess: () => { toast.success("Blocked"); setNewTerm(""); qc.invalidateQueries({ queryKey: ["admin", "blocked"] }); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const saveSyn = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const synonymsList = String(editing.synonymsText ?? "")
        .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
      await upsertSynFn({ data: { id: editing.id, term: editing.term, synonyms: synonymsList } });
      toast.success("Saved"); setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "synonyms"] });
    } catch (e: any) { toast.error(e.message ?? "Save failed"); }
    finally { setSaving(false); }
  };

  const synCols: any[] = [
    { accessorKey: "term", header: "Term", cell: ({ row }: any) => <span className="font-medium">{row.original.term}</span> },
    { accessorKey: "synonyms", header: "Synonyms", cell: ({ row }: any) => (
      <div className="flex flex-wrap gap-1">
        {(row.original.synonyms ?? []).map((s: string) => <Badge key={s} variant="secondary">{s}</Badge>)}
      </div>
    )},
    { id: "actions", header: "", cell: ({ row }: any) => (
      <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete?")) delSyn.mutate(row.original.id); }} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
        <Trash2 className="size-4" />
      </button>
    )},
  ];

  const blockCols: any[] = [
    { accessorKey: "term", header: "Blocked term" },
    { accessorKey: "created_at", header: "Added", cell: ({ row }: any) => new Date(row.original.created_at).toLocaleDateString() },
    { id: "actions", header: "", cell: ({ row }: any) => (
      <button onClick={() => delBlock.mutate(row.original.id)} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
        <Trash2 className="size-4" />
      </button>
    )},
  ];

  const popCols: any[] = [
    { accessorKey: "query", header: "Query" },
    { accessorKey: "hits", header: "Hits" },
    { accessorKey: "last_searched_at", header: "Last", cell: ({ row }: any) => row.original.last_searched_at ? new Date(row.original.last_searched_at).toLocaleString() : "—" },
  ];

  return (
    <AdminShell title="Search Manager">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Search Manager</h1>
          <p className="text-sm text-muted-foreground">Synonyms, blocked terms and popular queries.</p>
        </div>
        <Button onClick={() => setEditing({ term: "", synonymsText: "" })}>
          <Plus className="size-4 mr-1" /> New synonym
        </Button>
      </div>

      <div className="mb-6">
        <PanelCard title="Synonyms">
          <DataTable data={synonyms.data ?? []} columns={synCols} loading={synonyms.isLoading}
            searchPlaceholder="Search terms…"
            onRowClick={(row: any) => setEditing({ ...row, synonymsText: (row.synonyms ?? []).join(", ") })}
            getRowId={(r: any) => r.id} />
        </PanelCard>
      </div>

      <div className="mb-6">
        <PanelCard title="Blocked terms">
          <div className="flex gap-2 mb-3">
            <Input placeholder="Add term to block…" value={newTerm} onChange={(e) => setNewTerm(e.target.value)} />
            <Button onClick={() => newTerm.trim() && addBlock.mutate(newTerm.trim())} disabled={!newTerm.trim() || addBlock.isPending}>
              Block
            </Button>
          </div>
          <DataTable data={blocked.data ?? []} columns={blockCols} loading={blocked.isLoading} getRowId={(r: any) => r.id} />
        </PanelCard>
      </div>

      <PanelCard title="Popular searches">
        <DataTable data={popular.data ?? []} columns={popCols} loading={popular.isLoading}
          searchPlaceholder="Filter…" getRowId={(r: any) => r.id} />
      </PanelCard>

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)}
        title={editing?.id ? "Edit synonym" : "New synonym"} onSubmit={saveSyn} submitting={saving}>
        {editing && (
          <div className="grid gap-4 py-4">
            <F label="Term"><Input value={editing.term ?? ""} onChange={(e) => setEditing({ ...editing, term: e.target.value })} placeholder="restaurant" /></F>
            <F label="Synonyms (comma-separated)">
              <Input value={editing.synonymsText ?? ""} onChange={(e) => setEditing({ ...editing, synonymsText: e.target.value })} placeholder="cafe, dhaba, eatery" />
            </F>
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1.5"><Label>{label}</Label>{children}</div>;
}
