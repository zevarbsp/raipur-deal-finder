import { createFileRoute } from "@tanstack/react-router";
import { VerticalIndex } from "@/components/shared/VerticalIndex";
import { VERTICALS } from "@/lib/listings";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { property: "og:url", content: "/services" },
      { title: "Home & Local Services in Raipur | Raipur Deal" },
      {
        name: "description",
        content:
          "Book trusted plumbers, electricians, cleaners, tutors, salons and more across Raipur. Verified professionals at doorstep.",
      },
      { property: "og:title", content: "Raipur Services — Book Trusted Pros" },
      { property: "og:description", content: "Verified home & personal services across Raipur." },
    ],
  }),
  component: () => (
    <VerticalIndex config={VERTICALS.services} detailRoute="/services/$slug" />
  ),
});