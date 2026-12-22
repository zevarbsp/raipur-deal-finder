import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getBlogPostBySlug } from "@/lib/blog.functions";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { ChevronLeft } from "lucide-react";

const blogQO = (slug: string) =>
  queryOptions({
    queryKey: ["blog", slug],
    queryFn: async () => {
      const data = await getBlogPostBySlug({ data: { slug } });
      if (!data) throw notFound();
      return data;
    },
  });

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(blogQO(params.slug));
    return data;
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Post — Raipur Deal" }, { name: "robots", content: "noindex" }],
      };
    }
    const { post } = loaderData;
    const title = `${post.title} | Raipur Deal Blog`;
    const desc =
      post.excerpt ?? post.body?.slice(0, 155) ?? `${post.title} — Raipur Deal blog.`;
    const url = `https://raipurdeal.com/blog/${params.slug}`;
    const image = post.cover_image_url ?? undefined;
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (image) {
      meta.push({ property: "og:image", content: image });
      meta.push({ name: "twitter:image", content: image });
    }
    return {
      meta,
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: desc,
            image: image ?? undefined,
            datePublished: post.published_at ?? undefined,
            dateModified: post.updated_at ?? post.published_at ?? undefined,
            author: { "@type": "Person", name: post.author_name ?? "Raipur Deal" },
            publisher: {
              "@type": "Organization",
              name: "Raipur Deal",
            },
            mainEntityOfPage: url,
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "/" },
              { "@type": "ListItem", position: 2, name: "Blog", item: "/blog" },
              { "@type": "ListItem", position: 3, name: post.title, item: url },
            ],
          }),
        },
      ],
    };
  },
  component: BlogDetailPage,
});

function BlogDetailPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(blogQO(slug));
  const { post, related } = data;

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
        {post.body && (
          <div className="prose prose-neutral mt-8 max-w-none whitespace-pre-line text-base leading-relaxed">
            {post.body}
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