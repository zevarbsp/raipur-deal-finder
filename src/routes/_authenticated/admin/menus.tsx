import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { listMenus, upsertMenu } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/menus")({
  head: () => ({ meta: [{ title: "Menus — Admin" }, { name: "robots", content: "noindex" }] }),
  component: MenusPage,
});

const LOCATIONS = ["header", "footer", "bottom_nav", "drawer"];

function MenusPage() {
  const listFn = useServerFn(listMenus);
  const upsertFn = useServerFn(upsertMenu);
  const q = useQuery({ queryKey: ["admin","menus"], queryFn: () => listFn() });
  const [active, setActive] = useState<string>("header");
  const [text, setText] = useState<string>("[]");
  const [customLoc, setCustomLoc] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const menu = (q.data ?? []).find((m: any) => m.location === active);
    setText(JSON.stringify(menu?.items ?? [], null, 2));
  }, [active, q.data]);

  const save = async () => {
    let items: any[];
    try { items = JSON.parse(text); if (!Array.isArray(items)) throw new Error("Must be an array"); }
    catch (e: any) { toast.error("Invalid JSON: " + e.message); return; }
    setSaving(true);
    try {
      await upsertFn({ data: { location: active, items } });
      toast.success(`Saved ${active}`);
    } catch (e: any) { toast.error(e.message ?? "Save failed"); }
    finally { setSaving(false); }
  };

  const locations = Array.from(new Set([...LOCATIONS, ...(q.data ?? []).map((m: any) => m.location)]));

  return (
    <AdminShell title="Menus">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Menus</h1>
        <p className="text-sm text-muted-foreground">Header, footer, bottom nav and drawer link structure.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[220px,1fr]">
        <aside className="rounded-lg border border-border bg-background p-2">
          <ul className="space-y-0.5">
            {locations.map((loc) => (
              <li key={loc}>
                <button onClick={() => setActive(loc)}
                  className={"w-full text-left px-3 py-2 rounded text-sm " + (active === loc ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent")}>
                  {loc}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-border pt-3 space-y-2">
            <Label className="text-xs">Add location</Label>
            <Input value={customLoc} onChange={(e) => setCustomLoc(e.target.value)} placeholder="e.g. sidebar" />
            <Button variant="outline" size="sm" className="w-full" onClick={() => { if (customLoc) { setActive(customLoc); setCustomLoc(""); } }}>Create</Button>
          </div>
        </aside>
        <div className="rounded-lg border border-border bg-background p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="font-medium">{active}</p>
              <p className="text-xs text-muted-foreground">Array of items — each with label, to/url, optional icon and children.</p>
            </div>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={22} className="font-mono text-xs" />
          <details className="mt-3 text-xs text-muted-foreground">
            <summary className="cursor-pointer">Example schema</summary>
            <pre className="mt-2 rounded bg-muted p-2 overflow-x-auto">{`[
  { "label": "Home", "to": "/", "icon": "home" },
  { "label": "Shops", "to": "/shops" },
  { "label": "More", "children": [
    { "label": "Blog", "to": "/blog" }
  ] }
]`}</pre>
          </details>
        </div>
      </div>
    </AdminShell>
  );
}