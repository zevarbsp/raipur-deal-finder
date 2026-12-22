import { localPageHead } from "@/lib/seo/local-seo";
import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/marketplace")({
  head: () => localPageHead("/marketplace", "Online Shopping in Raipur | Raipur Deal", "Browse products listed by Raipur shops, including grocery, electronics, fashion and home essentials. Check seller details and availability."),
  component: () => (
    <VerticalIndex config={VERTICALS.marketplace} detailRoute="/marketplace/$slug" />
  ),
});