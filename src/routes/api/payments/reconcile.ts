import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
export const Route = createFileRoute("/api/payments/reconcile")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { reconcileDuePayments } = await import("@/lib/commerce/cashfree.server");
        return reconcileDuePayments(request);
      },
    },
  },
});
