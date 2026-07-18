import { useQuery } from "@tanstack/react-query";
import { listActiveWidgets } from "@/lib/widgets.functions";
import { WIDGET_REGISTRY } from "./widget-registry";

export function RightSidebar() {
  const { data, isLoading } = useQuery({
    queryKey: ["sidebar-widgets", "active"],
    queryFn: () => listActiveWidgets(),
    staleTime: 5 * 60_000,
  });

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-3xl bg-card" />
        ))}
      </div>
    );
  }

  const widgets = (data ?? []).slice(0, 6);
  if (widgets.length === 0) return null;

  return (
    <aside aria-label="Sidebar widgets" className="space-y-4">
      {widgets.map((w) => {
        const render = WIDGET_REGISTRY[w.key];
        if (!render) return null;
        return <div key={w.id}>{render(w)}</div>;
      })}
    </aside>
  );
}