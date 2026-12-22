import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CommerceShell, CommerceMessage } from "@/components/commerce/CommerceShell";
import { useCart } from "@/lib/commerce/use-cart";
import { checkoutLines } from "@/lib/commerce/cart";
import { formatMoney } from "@/lib/commerce/model";
import { supabase } from "@/integrations/supabase/client";
import { asCommerceClient, type Quote, type PaymentMethod } from "@/lib/commerce/types";
import { prepaidAvailability, placeCommerceOrder } from "@/lib/commerce/commerce.functions";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({
    meta: [{ title: "Checkout | Raipur Deal" }, { name: "robots", content: "noindex,nofollow" }],
  }),
  component: Checkout,
});
function checkoutKey(fingerprint: string) {
  try {
    const value = JSON.parse(sessionStorage.getItem("rdf-checkout-key") ?? "null");
    if (value?.fingerprint === fingerprint && typeof value.key === "string") return value.key;
    const key = crypto.randomUUID();
    sessionStorage.setItem("rdf-checkout-key", JSON.stringify({ fingerprint, key }));
    return key;
  } catch {
    return crypto.randomUUID();
  }
}
function Checkout() {
  const { user } = Route.useRouteContext();
  const { cart, clear } = useCart();
  const navigate = useNavigate();
  const [address, setAddress] = useState(""),
    [method, setMethod] = useState<PaymentMethod>("cod");
  const lines = checkoutLines(cart);
  const addresses = useQuery({
    queryKey: ["commerce", "addresses", user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("addresses")
        .select("id,label,recipient_name,phone,line1,line2,area,city,pincode,is_default")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const selected = address || addresses.data?.[0]?.id || "";
  const quote = useQuery({
    queryKey: ["commerce", "quote", user.id, selected, lines],
    enabled: Boolean(selected && lines.length),
    retry: false,
    queryFn: async () => {
      const { data, error } = await asCommerceClient(supabase).rpc("commerce_quote", {
        p_address: selected,
        p_items: lines,
      });
      if (error || !data) throw new Error(error?.message ?? "Unable to calculate order");
      return data as unknown as Quote;
    },
  });
  const availability = useServerFn(prepaidAvailability);
  const prepaid = useQuery({ queryKey: ["commerce", "prepaid"], queryFn: () => availability() });
  const place = useServerFn(placeCommerceOrder);
  const action = useMutation({
    mutationFn: async () => {
      if (!quote.data || !selected) throw new Error("Check your address and total");
      const fingerprint = JSON.stringify([
        user.id,
        selected,
        lines,
        method,
        quote.data.total_paise,
      ]);
      return place({
        data: {
          addressId: selected,
          items: lines,
          method,
          key: checkoutKey(fingerprint),
          expectedTotal: quote.data.total_paise,
        },
      });
    },
    onSuccess: async ({ orderId }) => {
      clear();
      try {
        sessionStorage.removeItem("rdf-checkout-key");
      } catch {}
      toast.success(method === "cod" ? "Order placed" : "Order reserved. Complete payment.");
      await navigate({ to: "/orders", search: { order: orderId } });
    },
    onError: (e: Error) => {
      toast.error(e.message);
      quote.refetch();
    },
  });
  return (
    <CommerceShell
      title="Checkout"
      subtitle="Confirm the delivery address and complete your order."
      back="/cart"
    >
      {!lines.length ? (
        <CommerceMessage>
          Your cart is empty.{" "}
          <Link className="underline" to="/shopping">
            Continue shopping
          </Link>
          .
        </CommerceMessage>
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_340px]">
          <section className="space-y-6">
            <div>
              <div className="mb-3 flex justify-between">
                <h2 className="font-bold">Delivery address</h2>
                <Link to="/account/addresses" className="text-sm underline">
                  Manage addresses
                </Link>
              </div>
              {addresses.isLoading ? (
                <CommerceMessage>Loading saved addresses…</CommerceMessage>
              ) : addresses.isError ? (
                <CommerceMessage alert>
                  Could not load addresses.{" "}
                  <Button variant="link" onClick={() => addresses.refetch()}>
                    Retry
                  </Button>
                </CommerceMessage>
              ) : !addresses.data?.length ? (
                <CommerceMessage>Add a saved address to see delivery availability.</CommerceMessage>
              ) : (
                <div className="space-y-2">
                  {addresses.data.map((a) => (
                    <label
                      key={a.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${selected === a.id ? "border-foreground bg-muted/20" : ""}`}
                    >
                      <input
                        type="radio"
                        name="address"
                        value={a.id}
                        checked={selected === a.id}
                        disabled={action.isPending}
                        onChange={() => setAddress(a.id)}
                      />
                      <div>
                        <p className="font-semibold">
                          {a.label} · {a.recipient_name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {a.line1} {a.line2}, {a.area}, {a.city} {a.pincode}
                        </p>
                        <p className="text-sm text-muted-foreground">{a.phone}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div>
              <h2 className="mb-3 font-bold">Payment</h2>
              <div className="space-y-2">
                <label className="flex items-center gap-3 rounded-xl border p-4">
                  <input
                    type="radio"
                    name="payment"
                    checked={method === "cod"}
                    disabled={action.isPending}
                    onChange={() => setMethod("cod")}
                  />
                  Cash on delivery
                </label>
                <label
                  className={`flex items-center gap-3 rounded-xl border p-4 ${!prepaid.data?.enabled ? "opacity-60" : ""}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={method === "prepaid"}
                    disabled={!prepaid.data?.enabled || action.isPending}
                    onChange={() => setMethod("prepaid")}
                  />
                  <div>
                    Prepaid · UPI/cards
                    <p className="text-xs text-muted-foreground">
                      {prepaid.data?.enabled
                        ? "Secure Cashfree checkout"
                        : "Online payment is not available yet"}
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </section>
          <aside className="h-fit rounded-2xl border bg-card p-5">
            <h2 className="font-bold">Order summary</h2>
            {quote.isFetching ? (
              <CommerceMessage>Checking stock and prices…</CommerceMessage>
            ) : quote.isError ? (
              <CommerceMessage alert>
                {(quote.error as Error).message}
                <Button variant="link" onClick={() => quote.refetch()}>
                  Recheck
                </Button>
              </CommerceMessage>
            ) : quote.data ? (
              <>
                <p className="mt-2 text-sm text-muted-foreground">{quote.data.merchant_name}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  {quote.data.items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-2">
                      <span>
                        {i.title} × {i.qty}
                      </span>
                      <span>{formatMoney(i.unit_price_paise * i.qty)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 space-y-2 border-t pt-3 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatMoney(quote.data.subtotal_paise)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery</span>
                    <span>{formatMoney(quote.data.delivery_paise)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>{formatMoney(quote.data.total_paise)}</span>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Estimated delivery: {quote.data.eta_minutes} minutes, subject to store operations.
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Select an address.</p>
            )}
            <Button
              className="mt-5 w-full"
              disabled={
                !quote.data ||
                quote.isFetching ||
                quote.isError ||
                action.isPending ||
                (method === "prepaid" && !prepaid.data?.enabled)
              }
              onClick={() => action.mutate()}
            >
              {action.isPending
                ? "Placing order…"
                : method === "cod"
                  ? "Place COD order"
                  : "Reserve & continue to payment"}
            </Button>
          </aside>
        </div>
      )}
    </CommerceShell>
  );
}
