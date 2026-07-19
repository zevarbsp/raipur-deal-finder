import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listBlogPosts } from "@/lib/blog.functions";
import { SiteLayout } from "@/components/layout/SiteLayout";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/blog" },
      { title: "Raipur Deal Blog — City Guides, News & Reviews" },
      {
        name: "description",
        content:
          "Editorial guides to Raipur — best cafés, neighbourhood picks, weekend plans, and money-saving tips for locals.",
      },
      { property: "og:title", content: "Raipur Deal Blog" },
      { property: "og:description", content: "City guides, news and reviews from Raipur." },
    ],
  }),
  component: BlogPage,
});

function BlogPage() {
  const fn = useServerFn(listBlogPosts);
  const q = useQuery({ queryKey: ["blog", "all"], queryFn: () => fn({ data: {} }) });
  return (
    <SiteLayout>
      <section className="border-b border-border bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-14 md:px-6">
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            The Raipur Journal
          </p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            City stories, honestly told.
          </h1>
          <p className="mt-3 max-w-xl text-base text-muted-foreground">
            Guides, reviews and local reporting from the streets of Raipur.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        {q.isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : (q.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No posts yet.</p>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {q.data!.map((post) => (
              <Link
                key={post.id}
                to="/blog/$slug"
                params={{ slug: post.slug }}
                className="group"
              >
                <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
                  {post.cover_image_url ? (
                    <img
                      src={post.cover_image_url}
                      alt={post.title}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-gradient-to-br from-muted to-accent/5">
                      <span className="font-serif text-3xl italic text-muted-foreground/50">
                        {post.title.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>
                <p className="mt-4 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  {post.category ?? "City"}
                </p>
                <h2 className="mt-1 text-xl font-bold leading-snug group-hover:underline">
                  {post.title}
                </h2>
                {post.excerpt && (
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                    {post.excerpt}
                  </p>
                )}
                <p className="mt-3 text-xs text-muted-foreground">
                  {post.author_name ?? "Raipur Deal"} ·{" "}
                  {post.published_at
                    ? new Date(post.published_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : ""}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}