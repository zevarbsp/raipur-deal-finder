import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { GripVertical, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import {
  listAllWidgets,
  reorderWidgets,
  updateWidget,
  type SidebarWidget,
} from "@/lib/widgets.functions";
import { AppShell } from "@/components/layout/AppShell";

export const Route = createFileRoute("/_authenticated/admin/widgets")({
  head: () => ({
    meta: [
      { title: "Sidebar Widgets — Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminWidgetsPage,
});

function AdminWidgetsPage() {
  const list = useServerFn(listAllWidgets);
  const toggle = useServerFn(updateWidget);
  const reorder = useServerFn(reorderWidgets);
  const qc = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["sidebar-widgets", "all"],
    queryFn: () => list(),
  });

  const [items, setItems] = useState<SidebarWidget[]>([]);
  useEffect(() => {
    if (data) setItems(data);
  }, [data]);

  const activeCount = items.filter((i) => i.enabled).length;

  const toggleMut = useMutation({
    mutationFn: (v: { id: string; enabled: boolean }) => toggle({ data: v }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sidebar-widgets"] });
      toast.success("Updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reorderMut = useMutation({
    mutationFn: (order: string[]) => reorder({ data: { order } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sidebar-widgets"] });
      toast.success("Order saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const dragIndex = useRef<number | null>(null);
  function onDragStart(i: number) {
    dragIndex.current = i;
  }
  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
  }
  function onDrop(i: number) {
    const from = dragIndex.current;
    dragIndex.current = null;
    if (from === null || from === i) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(i, 0, moved);
    setItems(next);
    reorderMut.mutate(next.map((n) => n.id));
  }

  return (
    <AppShell>
      <div className="px-5 py-6">
        <header className="mb-6">
          <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Admin
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Sidebar Widgets</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Drag to reorder. Only the first 6 enabled widgets show publicly.
            <span className="ml-2 font-semibold text-foreground">
              {activeCount} enabled
            </span>
          </p>
        </header>

        {isLoading && (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-2xl bg-card" />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
            {(error as Error).message}
          </div>
        )}

        {!isLoading && items.length > 0 && (
          <ul className="space-y-2">
            {items.map((w, i) => {
              const visible = w.enabled && i < 6;
              return (
                <li
                  key={w.id}
                  draggable
                  onDragStart={() => onDragStart(i)}
                  onDragOver={onDragOver}
                  onDrop={() => onDrop(i)}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
                >
                  <span
                    aria-hidden
                    className="cursor-grab text-muted-foreground"
                  >
                    <GripVertical className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {w.title}
                    </p>
                    {w.subtitle && (
                      <p className="truncate text-xs text-muted-foreground">
                        {w.subtitle}
                      </p>
                    )}
                  </div>
                  {visible && (
                    <span className="hidden shrink-0 rounded-full bg-accent/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-tighter text-accent sm:inline">
                      Live
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={toggleMut.isPending}
                    onClick={() =>
                      toggleMut.mutate({ id: w.id, enabled: !w.enabled })
                    }
                    aria-label={w.enabled ? "Disable widget" : "Enable widget"}
                    className={
                      w.enabled
                        ? "grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-background hover:opacity-90"
                        : "grid size-9 shrink-0 place-items-center rounded-full border border-border bg-background text-muted-foreground hover:border-foreground/20"
                    }
                  >
                    {w.enabled ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AppShell>
  );
}