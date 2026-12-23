import { localPageHead } from "@/lib/seo/local-seo";
import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/jobs")({
  head: () => localPageHead("/jobs", "Jobs in Raipur, Chhattisgarh | Raipur Deal", "Browse local job listings in Raipur, including full-time, part-time and internship opportunities."),
  component: () => (
    <VerticalIndex config={VERTICALS.jobs} detailRoute="/jobs/$slug" />
  ),
});