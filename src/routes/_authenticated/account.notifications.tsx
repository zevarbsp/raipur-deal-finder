import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AccountShell } from "@/components/account/AccountShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/account/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: NotificationsPage,
});

type Row = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  url: string | null;
  read_at: string | null;
  created_at: string;
};

function NotificationsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as Row[];
    },
  });

  const markAll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .is("read_at", null);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["account", "overview"] });
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notifications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Removed");
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["account", "overview"] });
    },
  });

  const unread = data?.filter((n) => !n.read_at).length ?? 0;

  return (
    <AccountShell title="Notifications" description={unread ? `${unread} unread` : "All caught up"}>
      <div className="mb-4 flex items-center justify-end">
        <Button
          variant="outline"
          size="sm"
          disabled={!unread || markAll.isPending}
          onClick={() => markAll.mutate()}
          className="rounded-full"
        >
          <Check className="mr-1 size-4" /> Mark all read
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Bell className="size-6" />}
          title="No notifications"
          description="Deal alerts and updates from businesses you follow will show up here."
        />
      ) : (
        <ul className="space-y-2">
          {data.map((n) => (
            <li
              key={n.id}
              className={`flex items-start gap-3 rounded-2xl border p-3 ${
                n.read_at ? "border-border bg-card" : "border-accent/30 bg-accent/5"
              }`}
            >
              <div className="mt-0.5 grid size-8 place-items-center rounded-full bg-muted text-muted-foreground">
                <Bell className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{n.title}</div>
                {n.body && <p className="text-sm text-muted-foreground">{n.body}</p>}
                {n.url && (
                  <a href={n.url} className="mt-1 inline-block text-xs text-accent hover:underline">
                    Open →
                  </a>
                )}
                <div className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => remove.mutate(n.id)} aria-label="Delete">
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}