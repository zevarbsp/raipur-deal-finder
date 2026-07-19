import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { listDirectory } from "@/lib/directory.functions";
import { DIRECTORY_GROUPS, getDirectoryGroup } from "@/lib/directory-groups";
import { DirectoryCard } from "./directory";

const listQO = (input: Record<string, unknown>) =>
  queryOptions({
    queryKey: ["directory", "group", input],
    queryFn: () => listDirectory({ data: input }),
  });

function inputFromSlug(slug: string) {
  const group = getDirectoryGroup(slug);
  if (!group) return null;
  return {
    vertical: group.filter.vertical,
    verticals: group.filter.verticals,
    categories: group.filter.categories,
    namePattern: group.filter.namePattern,
    limit: 120,
  };
}

export const Route = createFileRoute("/directory/$slug")({
  loader: async ({ context, params }) => {
    const input = inputFromSlug(params.slug);
    if (!input) throw notFound();
    await context.queryClient.ensureQueryData(listQO(input));
    return { group: getDirectoryGroup(params.slug)! };
  },
  head: ({ loaderData }) => {
    const title = loaderData
      ? `${loaderData.group.title} in Raipur — Raipur Deal`
      : "Directory — Raipur Deal";
    const description =
      loaderData?.group.description ??
      "Browse the Raipur business directory.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  errorComponent: ({ error }) => (
    <SiteLayout>
      <div className="p-8 text-sm text-destructive">{error.message}</div>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-2xl font-bold">Directory not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          That directory doesn't exist. Try browsing all businesses instead.
        </p>
        <Link
          to="/directory"
          className="mt-6 inline-flex rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background"
        >
          Back to Directory
        </Link>
      </div>
    </SiteLayout>
  ),
  component: GroupPage,
});

function GroupPage() {
  const { slug } = Route.useParams();
  const { group } = Route.useLoaderData();
  const input = inputFromSlug(slug)!;
  const { data: rows } = useSuspenseQuery(listQO(input));

  return (
    <SiteLayout>
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
          <Link
            to="/directory"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden /> All Directory
          </Link>
          <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            {group.title}
            <span className="ml-2 font-mono text-[10px] uppercase tracking-tight text-muted-foreground">
              · Raipur
            </span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {group.description}
          </p>
          <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
            {DIRECTORY_GROUPS.map((g) => (
              <Link
                key={g.slug}
                to={g.slug === "all" ? "/directory" : "/directory/$slug"}
                params={g.slug === "all" ? undefined : { slug: g.slug }}
                className={
                  g.slug === slug
                    ? "whitespace-nowrap rounded-full bg-foreground px-4 py-2 text-xs font-medium text-background"
                    : "whitespace-nowrap rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground"
                }
              >
                {g.title}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        <p className="mb-4 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{rows.length}</span>{" "}
          {rows.length === 1 ? "business" : "businesses"} in {group.title}
        </p>
        {rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center">
            <p className="text-sm font-semibold">
              No {group.title.toLowerCase()} listed yet.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              We're adding businesses in this category every day. Check back
              soon or list your business.
            </p>
            <Link
              to="/shops/new"
              className="mt-4 inline-flex rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background"
            >
              List your business
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((m) => (
              <li key={m.id}>
                <DirectoryCard merchant={m} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </SiteLayout>
  );
}