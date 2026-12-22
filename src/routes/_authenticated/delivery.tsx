import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { asCommerceClient, type OrderStatus } from "@/lib/commerce/types";
import { courierNext, formatMoney } from "@/lib/commerce/model";
import { fetchCommerceOrders } from "@/lib/commerce/order-queries";
import { CommerceShell, CommerceMessage } from "@/components/commerce/CommerceShell";
import { OrderCard } from "@/components/commerce/OrderCard";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/_authenticated/delivery")({
  head: () => ({
    meta: [
      { title: "Delivery dashboard | Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: Delivery,
});
function Delivery() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [collected, setCollected] = useState<Record<string, boolean>>({});
  const roles = useQuery({
    queryKey: ["commerce", "delivery-role", user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "delivery")
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    },
  });
  const orders = useQuery({
    queryKey: ["commerce", "orders", "delivery", user.id],
    enabled: roles.data === true,
    queryFn: () => fetchCommerceOrders({ courier: user.id }),
    refetchInterval: 20000,
  });
  const update = useMutation({
    mutationFn: async ({ id, status, cod }: { id: string; status: OrderStatus; cod: boolean }) => {
      const { error } = await asCommerceClient(supabase).rpc("commerce_transition", {
        p_order: id,
        p_next: status,
        p_cod_collected: cod,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Delivery status updated");
      qc.invalidateQueries({ queryKey: ["commerce", "orders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <CommerceShell
      title="Delivery partner"
      subtitle="Pick up assigned orders and update delivery status."
      back="/account"
    >
      {roles.isLoading ? (
        <CommerceMessage>Checking delivery access…</CommerceMessage>
      ) : roles.isError ? (
        <CommerceMessage alert>
          Could not check access.{" "}
          <Button variant="link" onClick={() => roles.refetch()}>
            Retry
          </Button>
        </CommerceMessage>
      ) : !roles.data ? (
        <CommerceMessage>
          This page is for approved delivery partners. Contact your Raipur Deal administrator.
        </CommerceMessage>
      ) : orders.isLoading ? (
        <CommerceMessage>Loading assigned orders…</CommerceMessage>
      ) : orders.isError ? (
        <CommerceMessage alert>
          Could not load assigned orders.{" "}
          <Button variant="link" onClick={() => orders.refetch()}>
            Retry
          </Button>
        </CommerceMessage>
      ) : !orders.data?.length ? (
        <CommerceMessage>No assigned deliveries.</CommerceMessage>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.data.map((o) => {
            const next = courierNext(o.status);
            const mustCollect = o.payment_method === "cod" && next === "delivered";
            return (
              <OrderCard key={o.id} order={o} showAddress>
                {mustCollect && (
                  <label className="flex w-full items-center gap-2 rounded-lg border p-3 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(collected[o.id])}
                      onChange={(e) => setCollected((v) => ({ ...v, [o.id]: e.target.checked }))}
                    />{" "}
                    I received {formatMoney(o.total_paise)} in cash.
                  </label>
                )}
                {next && (
                  <Button
                    disabled={update.isPending || (mustCollect && !collected[o.id])}
                    onClick={() =>
                      update.mutate({ id: o.id, status: next, cod: Boolean(collected[o.id]) })
                    }
                  >
                    {next === "out_for_delivery"
                      ? "Picked up / out for delivery"
                      : "Mark delivered"}
                  </Button>
                )}
                {!next && ["placed", "accepted", "packing"].includes(o.status) && (
                  <p className="text-xs text-muted-foreground">
                    Waiting for store to mark pickup ready.
                  </p>
                )}
              </OrderCard>
            );
          })}
        </div>
      )}
    </CommerceShell>
  );
}
