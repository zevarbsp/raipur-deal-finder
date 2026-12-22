import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
export const Route = createFileRoute("/api/payments/cashfree")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { cashfreeWebhook } = await import("@/lib/commerce/cashfree.server");
        return cashfreeWebhook(request);
      },
    },
  },
});
