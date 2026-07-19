import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { getTripPlan } from "@/lib/trip-planner.functions";
import { TripPlanCard } from "@/components/assistant/TripPlanCard";

const tripQuery = (slug: string) =>
  queryOptions({
    queryKey: ["trip", slug],
    queryFn: () => getTripPlan({ data: { slug } }),
    staleTime: 60_000,
  });

export const Route = createFileRoute("/trip/$slug")({
  loader: async ({ context, params }) => {
    const plan = await context.queryClient.ensureQueryData(tripQuery(params.slug));
    if (!plan) throw notFound();
    return plan;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title ?? "Trip Plan"} — Raipur Deal` },
      { name: "description", content: `AI-crafted trip itinerary to ${loaderData?.destination ?? "Raipur"} with places, restaurants, hotels & cost estimates.` },
      { property: "og:title", content: loaderData?.title ?? "Trip Plan" },
      { property: "og:description", content: `Trip itinerary for ${loaderData?.destination ?? "Raipur"} on Raipur Deal.` },
      ...(loaderData?.coverImageUrl ? [{ property: "og:image", content: loaderData.coverImageUrl }] : []),
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error, reset }) => (
    <div className="mx-auto max-w-lg p-8 text-center">
      <h1 className="text-lg font-semibold">Couldn't load this trip</h1>
      <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
      <button onClick={reset} className="mt-4 rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white">Retry</button>
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-lg p-8 text-center">
      <h1 className="text-lg font-semibold">Trip not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">This trip may have been unlisted.</p>
      <Link to="/" className="mt-4 inline-block rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white">Home</Link>
    </div>
  ),
  component: TripPage,
});

function TripPage() {
  const { slug } = Route.useParams();
  const { data: plan } = useSuspenseQuery(tripQuery(slug));
  if (!plan) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight">{plan.title}</h1>
      <p className="text-sm text-muted-foreground">
        AI trip plan · {plan.placesCovered.length} places · {plan.merchantsCovered.length} businesses
      </p>
      <div className="mt-5">
        <TripPlanCard plan={plan} />
      </div>
    </div>
  );
}
