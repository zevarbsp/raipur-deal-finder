import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { listDirectory, listDirectoryFacets } from "@/lib/directory.functions";
import { areaSlugFromDirectorySlug, localPageHead, publicUrl, serializeJsonLd } from "@/lib/seo/local-seo";
import { DIRECTORY_GROUPS, getDirectoryGroup, type DirectoryGroup } from "@/lib/directory-groups";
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
    const areaSlug = areaSlugFromDirectorySlug(params.slug);
    let group: DirectoryGroup | undefined;
    let input: Record<string, unknown> | null;
    if (areaSlug) {
      const facets = await context.queryClient.ensureQueryData(queryOptions({
        queryKey: ["directory", "facets"],
        queryFn: () => listDirectoryFacets(),
      }));
      const area = facets.areas.find((entry) => entry.slug === areaSlug);
      if (!area) throw notFound();
      group = {
        slug: params.slug,
        title: `Shops & businesses in ${area.name}`,
        description: `Browse local business listings in ${area.name}, Raipur, Chhattisgarh. Check categories, addresses and contact details where available.`,
        filter: {},
      };
      input = { area: area.slug, limit: 120 };
    } else {
      group = getDirectoryGroup(params.slug);
      input = inputFromSlug(params.slug);
      if (params.slug === "all") throw notFound();
    }
    if (!input || !group) throw notFound();
    const rows = await context.queryClient.ensureQueryData(listQO(input));
    return { group, input, hasListings: rows.length > 0 };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Directory — Raipur Deal" }, { name: "robots", content: "noindex" }] };
    const { group, hasListings } = loaderData;
    const path = `/directory/${group.slug}`;
    const title = areaSlugFromDirectorySlug(group.slug) ? `${group.title}, Raipur | Raipur Deal` : `${group.title} in Raipur | Raipur Deal`;
    return {
      ...localPageHead(path, title, group.description, !hasListings),
      scripts: [{
        type: "application/ld+json",
        children: serializeJsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: publicUrl("/") },
            { "@type": "ListItem", position: 2, name: "Directory", item: publicUrl("/directory") },
            { "@type": "ListItem", position: 3, name: group.title, item: publicUrl(path) },
          ],
        }),
      }],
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
  const { group, input } = Route.useLoaderData();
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