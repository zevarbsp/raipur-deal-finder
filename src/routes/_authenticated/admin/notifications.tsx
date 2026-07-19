import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Megaphone, Trash2, Send } from "lucide-react";
import {
  listRecentNotifications,
  broadcastNotification,
  deleteNotification,
} from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/notifications")({
  head: () => ({
    meta: [{ title: "Notifications — Admin" }, { name: "robots", content: "noindex" }],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listRecentNotifications);
  const broadcastFn = useServerFn(broadcastNotification);
  const deleteFn = useServerFn(deleteNotification);
  const q = useQuery({ queryKey: ["admin", "notifications"], queryFn: () => listFn() });
  const [composer, setComposer] = useState(false);
  const [form, setForm] = useState<any>({
    audience: "all",
    kind: "broadcast",
    title: "",
    body: "",
    url: "",
  });
  const [sending, setSending] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["admin", "notifications"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const send = async () => {
    if (!form.title || !form.body) {
      toast.error("Title and body required");
      return;
    }
    setSending(true);
    try {
      const res: any = await broadcastFn({
        data: {
          kind: form.kind || "broadcast",
          title: form.title,
          body: form.body,
          url: form.url || null,
          audience: form.audience,
        },
      });
      toast.success(`Sent to ${res.count} user${res.count === 1 ? "" : "s"}`);
      setComposer(false);
      setForm({ audience: "all", kind: "broadcast", title: "", body: "", url: "" });
      qc.invalidateQueries({ queryKey: ["admin", "notifications"] });
    } catch (e: any) {
      toast.error(e.message ?? "Send failed");
    } finally {
      setSending(false);
    }
  };

  const columns: any[] = [
    {
      accessorKey: "title",
      header: "Title",
      cell: ({ row }: any) => (
        <div className="min-w-0">
          <p className="font-medium truncate">{row.original.title}</p>
          <p className="text-xs text-muted-foreground line-clamp-1">{row.original.body}</p>
        </div>
      ),
    },
    {
      accessorKey: "kind",
      header: "Kind",
      cell: ({ row }: any) => <Badge variant="secondary">{row.original.kind}</Badge>,
    },
    {
      accessorKey: "user_id",
      header: "Recipient",
      cell: ({ row }: any) => (
        <span className="font-mono text-xs text-muted-foreground">
          {String(row.original.user_id).slice(0, 8)}…
        </span>
      ),
    },
    {
      accessorKey: "read_at",
      header: "Status",
      cell: ({ row }: any) =>
        row.original.read_at ? (
          <Badge variant="outline">Read</Badge>
        ) : (
          <Badge className="bg-primary/15 text-primary">Unread</Badge>
        ),
    },
    {
      accessorKey: "created_at",
      header: "Sent",
      cell: ({ row }: any) => new Date(row.original.created_at).toLocaleString(),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }: any) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (confirm("Delete notification?")) del.mutate(row.original.id);
          }}
          className="p-1.5 rounded hover:bg-destructive/10 text-destructive"
        >
          <Trash2 className="size-4" />
        </button>
      ),
    },
  ];

  return (
    <AdminShell title="Notifications">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Broadcast to audiences and review the outbox.
          </p>
        </div>
        <Button onClick={() => setComposer(true)}>
          <Megaphone className="size-4 mr-1" /> Broadcast
        </Button>
      </div>

      <PanelCard title="Outbox">
        <DataTable
          data={q.data ?? []}
          columns={columns}
          loading={q.isLoading}
          searchPlaceholder="Search notifications…"
          getRowId={(r: any) => r.id}
        />
      </PanelCard>

      <EntityDrawer
        open={composer}
        onOpenChange={setComposer}
        wide
        title="Broadcast notification"
        submitLabel={sending ? "Sending…" : "Send"}
        onSubmit={send}
        submitting={sending}
        footer={
          <>
            <Button variant="outline" onClick={() => setComposer(false)} disabled={sending}>
              Cancel
            </Button>
            <Button onClick={send} disabled={sending}>
              <Send className="size-4 mr-1" />
              {sending ? "Sending…" : "Send"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 py-4">
          <F label="Audience">
            <select
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value })}
            >
              <option value="all">All users</option>
              <option value="vendors">Vendors only</option>
              <option value="customers">Customers only</option>
            </select>
          </F>
          <F label="Kind">
            <Input
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value })}
              placeholder="broadcast, offer, system"
            />
          </F>
          <F label="Title">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </F>
          <F label="Message">
            <Textarea
              rows={4}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
          </F>
          <F label="Link URL (optional)">
            <Input
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="/deals/summer-sale"
            />
          </F>
          <p className="text-xs text-muted-foreground">
            Delivered as in-app notifications. Users see them under bell icon and in their account
            inbox.
          </p>
        </div>
      </EntityDrawer>
    </AdminShell>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
