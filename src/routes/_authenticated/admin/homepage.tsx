import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { EntityDrawer } from "@/components/admin/EntityDrawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2, ExternalLink } from "lucide-react";
import {
  listHomepageSections, upsertHomepageSection, deleteHomepageSection, reorderHomepageSections,
} from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/homepage")({
  head: () => ({ meta: [{ title: "Homepage Builder — Admin" }, { name: "robots", content: "noindex" }] }),
  component: HomepageBuilder,
});

const LAYOUTS = ["hero","grid","carousel","list","banner","cta"] as const;
const SOURCES = ["auto","manual","query"] as const;

function HomepageBuilder() {
  const qc = useQueryClient();
  const listFn = useServerFn(listHomepageSections);
  const upsertFn = useServerFn(upsertHomepageSection);
  const deleteFn = useServerFn(deleteHomepageSection);
  const reorderFn = useServerFn(reorderHomepageSections);
  const q = useQuery({ queryKey: ["admin","homepage_sections"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin","homepage_sections"] });

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => { toast.success("Deleted"); invalidate(); },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const move = async (idx: number, dir: -1 | 1) => {
    const items = [...(q.data ?? [])];
    const next = idx + dir;
    if (next < 0 || next >= items.length) return;
    [items[idx], items[next]] = [items[next], items[idx]];
    const order = items.map((s: any, i: number) => ({ id: s.id, position: i }));
    try { await reorderFn({ data: { order } }); toast.success("Reordered"); invalidate(); }
    catch (e: any) { toast.error(e.message ?? "Failed"); }
  };

  const toggle = async (row: any, field: "enabled" | "visible_desktop" | "visible_mobile") => {
    try {
      await upsertFn({ data: { ...cleanSection(row), [field]: !row[field] } });
      invalidate();
    } catch (e: any) { toast.error(e.message ?? "Failed"); }
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await upsertFn({ data: cleanSection(editing) });
      toast.success("Saved");
      setEditing(null);
      invalidate();
    } catch (e: any) { toast.error(e.message ?? "Save failed"); }
    finally { setSaving(false); }
  };

  return (
    <AdminShell title="Homepage Builder">
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Homepage Builder</h1>
          <p className="text-sm text-muted-foreground">Order and configure the sections shown on the homepage.</p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ExternalLink className="size-4" /> Preview
          </a>
          <Button onClick={() => setEditing({ key: "", layout: "grid", source: "auto", filters: {}, manual_items: [], item_limit: 12, position: (q.data?.length ?? 0), enabled: true, visible_desktop: true, visible_mobile: true })}>
            <Plus className="size-4 mr-1" /> New section
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-background divide-y divide-border">
        {q.isLoading && <div className="p-8 text-sm text-muted-foreground text-center">Loading…</div>}
        {!q.isLoading && (q.data ?? []).length === 0 && (
          <div className="p-8 text-sm text-muted-foreground text-center">No sections yet — homepage will use its built-in fallback.</div>
        )}
        {(q.data ?? []).map((s: any, idx: number) => (
          <div key={s.id} className="flex items-center gap-3 p-3 hover:bg-accent/40 cursor-pointer" onClick={() => setEditing({ ...s })}>
            <div className="flex flex-col">
              <button onClick={(e) => { e.stopPropagation(); move(idx, -1); }} className="p-0.5 rounded hover:bg-accent" disabled={idx === 0}><ArrowUp className="size-3.5" /></button>
              <button onClick={(e) => { e.stopPropagation(); move(idx, 1); }} className="p-0.5 rounded hover:bg-accent" disabled={idx === (q.data?.length ?? 0) - 1}><ArrowDown className="size-3.5" /></button>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium truncate">{s.title || s.key}</span>
                <Badge variant="secondary" className="capitalize">{s.layout}</Badge>
                <Badge variant="outline" className="capitalize">{s.source}</Badge>
                {!s.enabled && <Badge variant="destructive">Disabled</Badge>}
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                <code>{s.key}</code>{s.subtitle ? ` · ${s.subtitle}` : ""} · limit {s.item_limit}
              </p>
            </div>
            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
              <button title="Toggle enabled" onClick={() => toggle(s, "enabled")} className="p-1.5 rounded hover:bg-accent">
                {s.enabled ? <Eye className="size-4" /> : <EyeOff className="size-4 text-muted-foreground" />}
              </button>
              <button title="Delete" onClick={() => { if (confirm("Delete section?")) del.mutate(s.id); }} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <EntityDrawer open={!!editing} onOpenChange={(v) => !v && setEditing(null)} wide
        title={editing?.id ? "Edit section" : "New section"} onSubmit={save} submitting={saving}>
        {editing && (
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Key"><Input value={editing.key ?? ""} onChange={(e) => setEditing({ ...editing, key: e.target.value })} placeholder="hero_main" /></Field>
              <Field label="Position"><Input type="number" value={editing.position ?? 0} onChange={(e) => setEditing({ ...editing, position: Number(e.target.value) })} /></Field>
            </div>
            <Field label="Title"><Input value={editing.title ?? ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></Field>
            <Field label="Subtitle"><Input value={editing.subtitle ?? ""} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Layout">
                <Select value={editing.layout} onValueChange={(v) => setEditing({ ...editing, layout: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{LAYOUTS.map((l) => <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Source">
                <Select value={editing.source} onValueChange={(v) => setEditing({ ...editing, source: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SOURCES.map((l) => <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Item limit"><Input type="number" min={1} max={60} value={editing.item_limit ?? 12} onChange={(e) => setEditing({ ...editing, item_limit: Number(e.target.value) })} /></Field>
              <Field label="Sort by"><Input value={editing.sort_by ?? ""} onChange={(e) => setEditing({ ...editing, sort_by: e.target.value })} placeholder="rating_avg" /></Field>
            </div>
            <Field label="Filters (JSON)">
              <Textarea rows={4} value={JSON.stringify(editing.filters ?? {}, null, 2)}
                onChange={(e) => { try { setEditing({ ...editing, filters: JSON.parse(e.target.value || "{}") }); } catch { /* keep typing */ } }} />
            </Field>
            <Field label="Manual items (JSON array)">
              <Textarea rows={4} value={JSON.stringify(editing.manual_items ?? [], null, 2)}
                onChange={(e) => { try { setEditing({ ...editing, manual_items: JSON.parse(e.target.value || "[]") }); } catch { /* keep typing */ } }} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="CTA label"><Input value={editing.cta_label ?? ""} onChange={(e) => setEditing({ ...editing, cta_label: e.target.value })} /></Field>
              <Field label="CTA URL"><Input value={editing.cta_url ?? ""} onChange={(e) => setEditing({ ...editing, cta_url: e.target.value })} /></Field>
            </div>
            <Field label="Background"><Input value={editing.background ?? ""} onChange={(e) => setEditing({ ...editing, background: e.target.value })} placeholder="gradient token or hex" /></Field>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!editing.enabled} onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })} /> Enabled</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!editing.visible_desktop} onChange={(e) => setEditing({ ...editing, visible_desktop: e.target.checked })} /> Desktop</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!editing.visible_mobile} onChange={(e) => setEditing({ ...editing, visible_mobile: e.target.checked })} /> Mobile</label>
            </div>
          </div>
        )}
      </EntityDrawer>
    </AdminShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1.5"><Label>{label}</Label>{children}</div>;
}

function cleanSection(s: any) {
  return {
    id: s.id, key: s.key, title: s.title || null, subtitle: s.subtitle || null,
    layout: s.layout, source: s.source,
    filters: s.filters ?? {}, manual_items: s.manual_items ?? [],
    item_limit: Number(s.item_limit) || 12, sort_by: s.sort_by || null,
    position: Number(s.position) || 0,
    enabled: !!s.enabled, visible_desktop: !!s.visible_desktop, visible_mobile: !!s.visible_mobile,
    background: s.background || null, cta_label: s.cta_label || null, cta_url: s.cta_url || null,
  };
}