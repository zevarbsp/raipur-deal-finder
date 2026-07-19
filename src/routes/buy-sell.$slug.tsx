import { createFileRoute } from "@tanstack/react-router";
import { ListingDetailRoute } from "@/components/shared/ListingDetailRoute";
import { VERTICALS } from "@/lib/listings";
import { buildListingHead, listingQueryOptions } from "@/lib/seo/listing-seo";

export const Route = createFileRoute("/buy-sell/$slug")({
  loader: async ({ context, params }) => {
    const item = await context.queryClient.ensureQueryData(
      listingQueryOptions(params.slug),
    );
    return { item };
  },
  head: ({ loaderData }) =>
    buildListingHead(loaderData?.item, VERTICALS["buy-sell"], "/buy-sell"),
  component: RouteComponent,
});

function RouteComponent() {
  const { slug } = Route.useParams();
  return (
    <ListingDetailRoute slug={slug} config={VERTICALS["buy-sell"]} backTo="/buy-sell" />
  );
}
