import { createFileRoute } from "@tanstack/react-router";
import { ListingDetailRoute } from "@/components/shared/ListingDetailRoute";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/jobs/$slug")({
  component: RouteComponent,
});

function RouteComponent() {
  const { slug } = Route.useParams();
  return <ListingDetailRoute slug={slug} config={VERTICALS.jobs} backTo="/jobs" />;
}