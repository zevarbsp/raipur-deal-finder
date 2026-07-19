import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { DataTable } from "@/components/admin/DataTable";
import { EntityDrawer } from "@/components/admin/EntityDrawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import { listBlogPostsAdmin, upsertBlogPost, deleteBlogPost } from "@/lib/admin/content.functions";

export const Route = createFileRoute("/_authenticated/admin/blog")({
  head: () => ({ meta: [{ title: "Blog — Admin" }, { name: "robots", content: "noindex" }] }),
  component: BlogAdminPage,
});

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

function BlogAdminPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listBlogPostsAdmin);
  const upsertFn = useServerFn(upsertBlogPost);
  const deleteFn = useServerFn(deleteBlogPost);
  const q = useQuery({ queryKey: ["admin", "blog"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["admin", "blog"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await upsertFn({
        data: {
          id: editing.id,
          slug: editing.slug || slugify(editing.title ?? ""),
          title: editing.title,
          excerpt: editing.excerpt || null,
          body: editing.body || null,
          cover_image_url: editing.cover_image_url || null,
          author_name: editing.author_name || null,
          category: editing.category || null,
          tags: editing.tags
            ? Array.isArray(editing.tags)
              ? editing.tags
              : String(editing.tags)
                  .split(",")
                  .map((t: string) => t.trim())
                  .filter(Boolean)
            : null,
          is_published: !!editing.is_published,
          published_at: editing.published_at || null,
        },
      });
      toast.success("Saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "blog"] });
    } catch (e: any) {
      toast.error(e.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const columns: any[] = [
    {
      accessorKey: "title",
      header: "Post",
      cell: ({ row }: any) => (
        <div className="flex items-center gap-2">
          {row.original.cover_image_url && (
            <img
              src={row.original.cover_image_url}
              alt=""
              className="size-10 rounded object-cover"
            />
          )}
          <div className="min-w-0">
            <p className="font-medium truncate">{row.original.title}</p>
            <p className="text-xs text-muted-foreground truncate">/{row.original.slug}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }: any) => row.original.category ?? "—",
    },
    {
      accessorKey: "is_published",
      header: "Status",
      cell: ({ row }: any) =>
        row.original.is_published ? (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            Published
          </Badge>
        ) : (
          <Badge variant="outline">Draft</Badge>
        ),
    },
    {
      accessorKey: "published_at",
      header: "Published",
      cell: ({ row }: any) =>
        row.original.published_at ? new Date(row.original.published_at).toLocaleDateString() : "—",
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }: any) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (confirm("Delete post?")) del.mutate(row.original.id);
          }}
          className="p-1.5 rounded hover:bg-destructive/10 text-destructive"
        >
          <Trash2 className="size-4" />
        </button>
      ),
    },
  ];

  return (
    <AdminShell title="Blog">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Blog</h1>
          <p className="text-sm text-muted-foreground">City guides, reviews & editorial.</p>
        </div>
        <Button onClick={() => setEditing({ is_published: false })}>
          <Plus className="size-4 mr-1" /> New post
        </Button>
      </div>
      <DataTable
        data={q.data ?? []}
        columns={columns}
        loading={q.isLoading}
        searchPlaceholder="Search posts…"
        onRowClick={(row: any) => setEditing({ ...row })}
        getRowId={(r: any) => r.id}
      />

      <EntityDrawer
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        wide
        title={editing?.id ? "Edit post" : "New post"}
        onSubmit={save}
        submitting={saving}
      >
        {editing && (
          <div className="grid gap-4 py-4">
            <F label="Title">
              <Input
                value={editing.title ?? ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    title: e.target.value,
                    slug: editing.id ? editing.slug : slugify(e.target.value),
                  })
                }
              />
            </F>
            <F label="Slug">
              <Input
                value={editing.slug ?? ""}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="font-mono text-sm"
              />
            </F>
            <F label="Excerpt">
              <Textarea
                rows={2}
                value={editing.excerpt ?? ""}
                onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
              />
            </F>
            <F label="Cover image URL">
              <Input
                value={editing.cover_image_url ?? ""}
                onChange={(e) => setEditing({ ...editing, cover_image_url: e.target.value })}
              />
            </F>
            <div className="grid grid-cols-2 gap-3">
              <F label="Author">
                <Input
                  value={editing.author_name ?? ""}
                  onChange={(e) => setEditing({ ...editing, author_name: e.target.value })}
                />
              </F>
              <F label="Category">
                <Input
                  value={editing.category ?? ""}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                />
              </F>
            </div>
            <F label="Tags (comma-separated)">
              <Input
                value={Array.isArray(editing.tags) ? editing.tags.join(", ") : (editing.tags ?? "")}
                onChange={(e) => setEditing({ ...editing, tags: e.target.value })}
              />
            </F>
            <F label="Body (markdown)">
              <Textarea
                rows={12}
                value={editing.body ?? ""}
                className="font-mono text-sm"
                onChange={(e) => setEditing({ ...editing, body: e.target.value })}
              />
            </F>
            <div className="grid grid-cols-2 gap-3">
              <F label="Publish date">
                <Input
                  type="datetime-local"
                  value={editing.published_at?.slice(0, 16) ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      published_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                />
              </F>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!editing.is_published}
                  onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })}
                />{" "}
                Published
              </label>
            </div>
          </div>
        )}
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
