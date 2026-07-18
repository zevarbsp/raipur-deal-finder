import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getListingBySlug } from "@/lib/listings.functions";
import type { VerticalConfig } from "@/lib/listings";
import { ListingDetailView } from "./ListingDetail";
import { SiteLayout } from "@/components/layout/SiteLayout";

export function ListingDetailRoute({
  slug,
  config,
  backTo,
}: {
  slug: string;
  config: VerticalConfig;
  backTo: string;
}) {
  const fn = useServerFn(getListingBySlug);
  const q = useQuery({
    queryKey: ["listing", slug],
    queryFn: () => fn({ data: { slug } }),
  });

  if (q.isLoading) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-6">
          <div className="h-96 animate-pulse rounded-3xl bg-muted" />
        </div>
      </SiteLayout>
    );
  }
  if (!q.data) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-6xl px-4 py-24 text-center md:px-6">
          <h1 className="text-2xl font-bold">Listing not found</h1>
          <p className="mt-2 text-muted-foreground">
            This {config.emptyLabel.replace(/s$/, "")} is no longer available.
          </p>
        </div>
      </SiteLayout>
    );
  }
  return <ListingDetailView item={q.data} config={config} backTo={backTo} />;
}