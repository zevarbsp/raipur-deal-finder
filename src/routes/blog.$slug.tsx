import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getBlogPostBySlug } from "@/lib/blog.functions";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { ChevronLeft } from "lucide-react";

export const Route = createFileRoute("/blog/$slug")({
  component: BlogDetailPage,
});

function BlogDetailPage() {
  const { slug } = Route.useParams();
  const fn = useServerFn(getBlogPostBySlug);
  const q = useQuery({
    queryKey: ["blog", slug],
    queryFn: () => fn({ data: { slug } }),
  });

  if (q.isLoading) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-3xl px-4 py-16 md:px-6">
          <div className="h-96 animate-pulse rounded-2xl bg-muted" />
        </div>
      </SiteLayout>
    );
  }
  if (!q.data) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-3xl px-4 py-24 text-center md:px-6">
          <h1 className="text-2xl font-bold">Post not found</h1>
          <Link to="/blog" className="mt-4 inline-block text-sm underline">
            Back to blog
          </Link>
        </div>
      </SiteLayout>
    );
  }
  const { post, related } = q.data;

  return (
    <SiteLayout>
      <article className="mx-auto max-w-3xl px-4 pb-16 pt-8 md:px-6">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-3" aria-hidden /> Back to blog
        </Link>
        <p className="mt-6 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
          {post.category ?? "City"}
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">
          {post.title}
        </h1>
        {post.excerpt && (
          <p className="mt-4 text-lg text-muted-foreground">{post.excerpt}</p>
        )}
        <p className="mt-6 text-xs text-muted-foreground">
          {post.author_name ?? "Raipur Deal"} ·{" "}
          {post.published_at
            ? new Date(post.published_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })
            : ""}
        </p>
        {post.cover_image_url && (
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="mt-8 w-full rounded-2xl"
          />
        )}
        {post.content_md && (
          <div className="prose prose-neutral mt-8 max-w-none whitespace-pre-line text-base leading-relaxed">
            {post.content_md}
          </div>
        )}

        {related.length > 0 && (
          <section className="mt-16 border-t border-border pt-10">
            <h2 className="mb-6 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Keep reading
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  to="/blog/$slug"
                  params={{ slug: r.slug }}
                  className="group"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-xl bg-muted">
                    {r.cover_image_url && (
                      <img
                        src={r.cover_image_url}
                        alt={r.title}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <h3 className="mt-3 text-sm font-bold group-hover:underline">
                    {r.title}
                  </h3>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </SiteLayout>
  );
}