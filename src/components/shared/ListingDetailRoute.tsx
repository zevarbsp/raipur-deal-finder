import { useSuspenseQuery } from "@tanstack/react-query";
import type { VerticalConfig } from "@/lib/listings";
import { listingQueryOptions } from "@/lib/seo/listing-seo";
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
  const { data } = useSuspenseQuery(listingQueryOptions(slug));
  return <ListingDetailView item={data} config={config} backTo={backTo} />;
}

export function ListingDetailFallback() {
  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <div className="h-96 animate-pulse rounded-3xl bg-muted" />
      </div>
    </SiteLayout>
  );
}