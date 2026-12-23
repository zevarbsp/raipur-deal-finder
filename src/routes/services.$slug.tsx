import { createFileRoute, notFound } from "@tanstack/react-router";
import { ListingDetailRoute } from "@/components/shared/ListingDetailRoute";
import { VERTICALS } from "@/lib/listings";
import { buildListingHead, listingQueryOptions } from "@/lib/seo/listing-seo";

export const Route = createFileRoute("/services/$slug")({
  loader: async ({ context, params }) => {
    const item = await context.queryClient.ensureQueryData(
      listingQueryOptions(params.slug),
    );
    if (item.type !== VERTICALS.services.type) throw notFound();
    return { item };
  },
  head: ({ loaderData }) =>
    buildListingHead(loaderData?.item, VERTICALS.services, "/services"),
  component: RouteComponent,
});

function RouteComponent() {
  const { slug } = Route.useParams();
  return (
    <ListingDetailRoute slug={slug} config={VERTICALS.services} backTo="/services" />
  );
}
