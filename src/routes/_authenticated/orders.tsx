import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { CommerceShell, CommerceMessage } from "@/components/commerce/CommerceShell";
import { OrderCard, type OrderWithItems } from "@/components/commerce/OrderCard";
import { fetchCommerceOrders } from "@/lib/commerce/order-queries";
import { startPrepaidPayment, verifyPrepaidPayment } from "@/lib/commerce/commerce.functions";
import { openCashfree } from "@/lib/commerce/checkout-client";
import { asCommerceClient } from "@/lib/commerce/types";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/_authenticated/orders")({
  validateSearch: (s: Record<string, unknown>) => ({
    order: typeof s.order === "string" && /^[a-f0-9-]{36}$/i.test(s.order) ? s.order : undefined,
  }),
  head: () => ({
    meta: [{ title: "My orders | Raipur Deal" }, { name: "robots", content: "noindex,nofollow" }],
  }),
  component: Orders,
});
function Orders() {
  const { user } = Route.useRouteContext();
  const { order: highlight } = Route.useSearch();
  const qc = useQueryClient();
  const key = ["commerce", "orders", "customer", user.id];
  const orders = useQuery({
    queryKey: key,
    queryFn: () => fetchCommerceOrders({ customer: user.id }),
    refetchInterval: 30000,
  });
  const verify = useServerFn(verifyPrepaidPayment),
    start = useServerFn(startPrepaidPayment);
  const [busy, setBusy] = useState<string | null>(null),
    [checked, setChecked] = useState<string | null>(null);
  const reconcile = async (id: string, quiet = false) => {
    setBusy(id);
    try {
      const result = await verify({ data: { orderId: id } });
      if (!quiet)
        toast.success(
          result.status === "placed"
            ? "Payment verified"
            : result.status === "cancelled"
              ? "Payment expired; stock released"
              : "Payment is not confirmed yet",
        );
      await qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      if (!quiet) toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  useEffect(() => {
    if (
      highlight &&
      highlight !== checked &&
      orders.data?.some(
        (o) =>
          o.id === highlight && o.payment_status === "pending" && Boolean(o.gateway_started_at),
      )
    ) {
      setChecked(highlight);
      void reconcile(highlight, true);
    }
  }, [highlight, checked, orders.data]);
  const pay = async (o: OrderWithItems) => {
    setBusy(o.id);
    try {
      const result = await start({ data: { orderId: o.id } });
      if (result.sessionId) await openCashfree(result.sessionId, result.mode);
      else await reconcile(o.id);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await asCommerceClient(supabase).rpc("commerce_transition", {
        p_order: id,
        p_next: "cancelled",
        p_cod_collected: false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Order cancelled");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <CommerceShell
      title="My orders"
      subtitle="Check payment and follow your order from the store to your doorstep."
      back="/account"
    >
      <div className="mb-4 flex justify-end">
        <Button variant="outline" size="sm" onClick={() => orders.refetch()}>
          Refresh
        </Button>
      </div>
      {orders.isLoading ? (
        <CommerceMessage>Loading orders…</CommerceMessage>
      ) : orders.isError ? (
        <CommerceMessage alert>
          Unable to load orders.{" "}
          <Button variant="link" onClick={() => orders.refetch()}>
            Retry
          </Button>
        </CommerceMessage>
      ) : !orders.data?.length ? (
        <CommerceMessage>
          No orders yet.{" "}
          <Link className="underline" to="/shopping">
            Start shopping
          </Link>
        </CommerceMessage>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.data.map((o) => (
            <OrderCard key={o.id} order={o} highlight={o.id === highlight} showAddress>
              {o.status === "awaiting_payment" && (
                <>
                  <Button
                    disabled={
                      busy !== null ||
                      Boolean(o.expires_at && new Date(o.expires_at).getTime() <= Date.now())
                    }
                    onClick={() => pay(o)}
                  >
                    Pay securely
                  </Button>
                  <Button
                    variant="outline"
                    disabled={busy !== null}
                    onClick={() => reconcile(o.id)}
                  >
                    Verify payment status
                  </Button>
                  <p className="w-full text-xs text-muted-foreground">
                    Stock held until payment expires. Don't pay again if your account was debited;
                    verify status first.
                  </p>
                </>
              )}
              {o.status === "placed" && o.payment_method === "cod" && (
                <Button
                  variant="outline"
                  disabled={cancel.isPending}
                  onClick={() => {
                    if (window.confirm("Cancel this COD order?")) cancel.mutate(o.id);
                  }}
                >
                  Cancel COD order
                </Button>
              )}
            </OrderCard>
          ))}
        </div>
      )}
    </CommerceShell>
  );
}
