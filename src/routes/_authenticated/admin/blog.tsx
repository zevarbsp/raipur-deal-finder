import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FileText, ImageOff, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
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
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; title: string } | null>(null);

  const stats = useMemo(() => {
    const rows = q.data ?? [];
    const published = rows.filter((r: any) => r.is_published).length;
    return { total: rows.length, published, drafts: rows.length - published };
  }, [q.data]);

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
        <div className="flex min-w-0 items-center gap-3">
          {row.original.cover_image_url ? (
            <img
              src={row.original.cover_image_url}
              alt=""
              loading="lazy"
              className="size-10 shrink-0 rounded-md object-cover ring-1 ring-border"
            />
          ) : (
            <div className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
              <ImageOff className="size-4" aria-hidden />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium">{row.original.title}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">/{row.original.slug}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }: any) =>
        row.original.category ? (
          <Badge variant="secondary" className="font-normal">
            {row.original.category}
          </Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      accessorKey: "is_published",
      header: "Status",
      cell: ({ row }: any) =>
        row.original.is_published ? (
          <Badge className="gap-1.5 bg-emerald-500/15 font-normal text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">
            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden /> Published
          </Badge>
        ) : (
          <Badge variant="outline" className="gap-1.5 font-normal">
            <span className="size-1.5 rounded-full bg-muted-foreground/60" aria-hidden /> Draft
          </Badge>
        ),
    },
    {
      accessorKey: "published_at",
      header: "Published",
      cell: ({ row }: any) =>
        row.original.published_at ? (
          <time
            dateTime={row.original.published_at}
            className="text-sm tabular-nums text-muted-foreground"
          >
            {new Date(row.original.published_at).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </time>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }: any) => (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Delete post ${row.original.title}`}
          onClick={(e) => {
            e.stopPropagation();
            setConfirmDelete({ id: row.original.id, title: row.original.title });
          }}
          className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-4" aria-hidden />
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Blog">
      <header className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">Blog</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            City guides, reviews & editorial content.
          </p>
        </div>
        <Button
          onClick={() => setEditing({ is_published: false })}
          className="shrink-0"
          size="sm"
        >
          <Plus className="mr-1.5 size-4" aria-hidden /> New post
        </Button>
      </header>

      <div className="mb-4 grid grid-cols-3 gap-3">
        <StatCard label="Total posts" value={stats.total} loading={q.isLoading} />
        <StatCard label="Published" value={stats.published} loading={q.isLoading} tone="success" />
        <StatCard label="Drafts" value={stats.drafts} loading={q.isLoading} tone="muted" />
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
          <div className="grid gap-6 py-4">
            <FormSection title="Basics" description="Headline, URL slug and short excerpt.">
              <F label="Title" htmlFor="post-title" required>
                <Input
                  id="post-title"
                  value={editing.title ?? ""}
                  placeholder="e.g. Best breakfast spots in Raipur"
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      title: e.target.value,
                      slug: editing.id ? editing.slug : slugify(e.target.value),
                    })
                  }
                />
              </F>
              <F
                label="Slug"
                htmlFor="post-slug"
                hint={`/blog/${editing.slug || "your-post"}`}
              >
                <Input
                  id="post-slug"
                  value={editing.slug ?? ""}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  className="font-mono text-sm"
                />
              </F>
              <F
                label="Excerpt"
                htmlFor="post-excerpt"
                hint={`${(editing.excerpt ?? "").length}/160`}
              >
                <Textarea
                  id="post-excerpt"
                  rows={2}
                  maxLength={200}
                  placeholder="One or two lines that appear in cards and search results."
                  value={editing.excerpt ?? ""}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                />
              </F>
            </FormSection>

            <FormSection title="Media & meta" description="Cover image, author and taxonomy.">
              <F label="Cover image URL" htmlFor="post-cover">
                <Input
                  id="post-cover"
                  type="url"
                  inputMode="url"
                  placeholder="https://…"
                  value={editing.cover_image_url ?? ""}
                  onChange={(e) => setEditing({ ...editing, cover_image_url: e.target.value })}
                />
                {editing.cover_image_url ? (
                  <div className="mt-2 overflow-hidden rounded-md ring-1 ring-border">
                    <img
                      src={editing.cover_image_url}
                      alt="Cover preview"
                      className="aspect-video w-full object-cover"
                    />
                  </div>
                ) : null}
              </F>
              <div className="grid gap-3 sm:grid-cols-2">
                <F label="Author" htmlFor="post-author">
                  <Input
                    id="post-author"
                    value={editing.author_name ?? ""}
                    onChange={(e) => setEditing({ ...editing, author_name: e.target.value })}
                  />
                </F>
                <F label="Category" htmlFor="post-category">
                  <Input
                    id="post-category"
                    value={editing.category ?? ""}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  />
                </F>
              </div>
              <F label="Tags" htmlFor="post-tags" hint="Comma-separated">
                <Input
                  id="post-tags"
                  placeholder="food, guide, weekend"
                  value={
                    Array.isArray(editing.tags) ? editing.tags.join(", ") : (editing.tags ?? "")
                  }
                  onChange={(e) => setEditing({ ...editing, tags: e.target.value })}
                />
              </F>
            </FormSection>

            <FormSection title="Content" description="Markdown supported.">
              <F label="Body" htmlFor="post-body">
                <Textarea
                  id="post-body"
                  rows={14}
                  value={editing.body ?? ""}
                  className="font-mono text-sm leading-relaxed"
                  placeholder="# Heading&#10;&#10;Write your post here…"
                  onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                />
              </F>
            </FormSection>

            <FormSection title="Publishing" description="Schedule and visibility.">
              <div className="grid gap-4 sm:grid-cols-2">
                <F label="Publish date" htmlFor="post-date">
                  <Input
                    id="post-date"
                    type="datetime-local"
                    value={editing.published_at?.slice(0, 16) ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        published_at: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : null,
                      })
                    }
                  />
                </F>
                <div className="flex items-end">
                  <ToggleRow
                    checked={!!editing.is_published}
                    onChange={(v) => setEditing({ ...editing, is_published: v })}
                    label="Published"
                    description="Visible on the public blog."
                  />
                </div>
              </div>
            </FormSection>
          </div>
        )}
      </EntityDrawer>

      <AlertDialog
        open={!!confirmDelete}
        onOpenChange={(v) => !v && setConfirmDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>
              “{confirmDelete?.title}” will be removed. This action can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmDelete) del.mutate(confirmDelete.id);
                setConfirmDelete(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}

function F({
  label,
  htmlFor,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={htmlFor} className="text-xs font-medium">
          {label}
          {required ? <span className="ml-0.5 text-destructive">*</span> : null}
        </Label>
        {hint ? (
          <span className="truncate text-[11px] tabular-nums text-muted-foreground">{hint}</span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-3 rounded-xl border border-border bg-card/50 p-4">
      <header>
        <h3 className="text-sm font-semibold">{title}</h3>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </header>
      <div className="grid gap-3">{children}</div>
    </section>
  );
}

function ToggleRow({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {description ? (
          <p className="truncate text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          checked ? "bg-emerald-500" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "inline-block size-5 transform rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-5" : "translate-x-0.5",
          )}
        />
      </button>
    </div>
  );
}

function StatCard({
  label,
  value,
  loading,
  tone,
}: {
  label: string;
  value: number;
  loading?: boolean;
  tone?: "success" | "muted";
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="mt-1 flex items-baseline gap-2">
        <span
          className={cn(
            "text-2xl font-semibold tabular-nums",
            tone === "success" && "text-emerald-600 dark:text-emerald-400",
            tone === "muted" && "text-muted-foreground",
          )}
        >
          {loading ? "—" : value}
        </span>
        {tone === "success" && !loading && value > 0 ? (
          <FileText className="size-3.5 text-emerald-500/70" aria-hidden />
        ) : null}
      </div>
    </div>
  );
}
