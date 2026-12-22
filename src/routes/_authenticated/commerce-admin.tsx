import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { asCommerceClient, type Zone, type OrderStatus } from "@/lib/commerce/types";
import { formatMoney, toPaise, sellerNext, ORDER_LABELS } from "@/lib/commerce/model";
import { fetchCommerceOrders } from "@/lib/commerce/order-queries";
import { verifyPrepaidPayment } from "@/lib/commerce/commerce.functions";
import { CommerceShell, CommerceMessage } from "@/components/commerce/CommerceShell";
import { OrderCard } from "@/components/commerce/OrderCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export const Route = createFileRoute("/_authenticated/commerce-admin")({
  head: () => ({
    meta: [
      { title: "Commerce administration | Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: CommerceAdmin,
});
const initialZone = { pincode: "", label: "", fee: "", eta: "", active: false };
function CommerceAdmin() {
  const { user } = Route.useRouteContext();
  const db = asCommerceClient(supabase);
  const qc = useQueryClient();
  const [section, setSection] = useState<"orders" | "zones" | "couriers">("orders"),
    [zone, setZone] = useState(initialZone),
    [search, setSearch] = useState(""),
    [term, setTerm] = useState(""),
    [assignment, setAssignment] = useState<Record<string, string>>({}),
    [filter, setFilter] = useState("active");
  const access = useQuery({
    queryKey: ["commerce", "admin", user.id],
    queryFn: async () => {
      const { data, error } = await db.rpc("commerce_admin", { uid: user.id });
      if (error) throw error;
      return data === true;
    },
  });
  const can = access.data === true;
  const orders = useQuery({
    queryKey: ["commerce", "orders", "admin", user.id],
    queryFn: () => fetchCommerceOrders({ admin: true }),
    enabled: can && section === "orders",
    refetchInterval: 30000,
  });
  const zones = useQuery({
    queryKey: ["commerce", "zones", user.id],
    queryFn: async () => {
      const { data, error } = await db.from("commerce_zones").select("*").order("pincode");
      if (error) throw error;
      return data ?? [];
    },
    enabled: can && section === "zones",
  });
  const couriers = useQuery({
    queryKey: ["commerce", "couriers", user.id],
    queryFn: async () => {
      const { data, error } = await db.rpc("commerce_couriers", {});
      if (error) throw error;
      return data ?? [];
    },
    enabled: can,
  });
  const candidates = useQuery({
    queryKey: ["commerce", "courier-candidates", user.id, term],
    queryFn: async () => {
      const { data, error } = await db.rpc("commerce_find_delivery_candidates", { p_search: term });
      if (error) throw error;
      return data ?? [];
    },
    enabled: can && section === "couriers" && term.trim().length >= 2,
  });
  const saveZone = useMutation({
    mutationFn: async () => {
      if (
        !/^\d{6}$/.test(zone.pincode) ||
        !zone.label.trim() ||
        !Number.isInteger(Number(zone.eta))
      )
        throw new Error("Enter a valid pincode, label and delivery ETA");
      const { error } = await db.rpc("commerce_save_zone", {
        p_pin: zone.pincode,
        p_label: zone.label.trim(),
        p_fee: toPaise(zone.fee || "0"),
        p_eta: Number(zone.eta),
        p_active: zone.active,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Delivery zone saved");
      setZone(initialZone);
      qc.invalidateQueries({ queryKey: ["commerce", "zones"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const grant = useMutation({
    mutationFn: async ({ id, enable }: { id: string; enable: boolean }) => {
      const { error } = await db.rpc("commerce_set_delivery_role", { p_user: id, p_grant: enable });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Delivery role updated");
      qc.invalidateQueries({ queryKey: ["commerce", "couriers"] });
      qc.invalidateQueries({ queryKey: ["commerce", "courier-candidates"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const assign = useMutation({
    mutationFn: async ({ order, courier }: { order: string; courier: string }) => {
      const { error } = await db.rpc("commerce_assign", { p_order: order, p_courier: courier });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Delivery partner assigned");
      qc.invalidateQueries({ queryKey: ["commerce", "orders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const transition = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const { error } = await db.rpc("commerce_transition", {
        p_order: id,
        p_next: status,
        p_cod_collected: false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Order updated");
      qc.invalidateQueries({ queryKey: ["commerce", "orders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const verify = useServerFn(verifyPrepaidPayment);
  const reconcile = useMutation({
    mutationFn: (id: string) => verify({ data: { orderId: id } }),
    onSuccess: (r) => {
      toast.success(`Gateway status: ${ORDER_LABELS[r.status] ?? r.status}`);
      qc.invalidateQueries({ queryKey: ["commerce", "orders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const editZone = (z: Zone) =>
    setZone({
      pincode: z.pincode,
      label: z.label,
      fee: String(z.fee_paise / 100),
      eta: String(z.eta_minutes),
      active: z.active,
    });
  const filtered = (orders.data ?? []).filter(
    (o) =>
      filter === "all" ||
      (filter === "pending"
        ? o.status === "awaiting_payment"
        : !["awaiting_payment", "delivered", "cancelled"].includes(o.status)),
  );
  return (
    <CommerceShell
      title="Commerce operations"
      subtitle="Manage Raipur delivery areas, registered couriers and orders. Only city and super admins can access this panel."
      back="/admin"
    >
      {access.isLoading ? (
        <CommerceMessage>Checking admin access…</CommerceMessage>
      ) : access.isError ? (
        <CommerceMessage alert>Unable to check access.</CommerceMessage>
      ) : !can ? (
        <CommerceMessage alert>Commerce administration access is required.</CommerceMessage>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap gap-2">
            {(["orders", "zones", "couriers"] as const).map((s) => (
              <Button
                key={s}
                variant={section === s ? "default" : "outline"}
                onClick={() => setSection(s)}
              >
                {s === "orders" ? "Orders" : s === "zones" ? "Delivery zones" : "Delivery partners"}
              </Button>
            ))}
          </div>
          {section === "orders" ? (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <label className="text-sm">
                  Filter{" "}
                  <select
                    className="rounded-md border bg-background p-2"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="pending">Awaiting payment</option>
                    <option value="all">All recent orders</option>
                  </select>
                </label>
                <Button variant="outline" size="sm" onClick={() => orders.refetch()}>
                  Refresh
                </Button>
              </div>
              {orders.isLoading ? (
                <CommerceMessage>Loading orders…</CommerceMessage>
              ) : orders.isError ? (
                <CommerceMessage alert>Unable to load orders.</CommerceMessage>
              ) : !filtered.length ? (
                <CommerceMessage>No matching orders.</CommerceMessage>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filtered.map((o) => {
                    const next = sellerNext(o.status);
                    const assignable = ["placed", "accepted", "packing", "ready"].includes(
                      o.status,
                    );
                    return (
                      <OrderCard key={o.id} order={o} showAddress>
                        {assignable && (
                          <div className="flex w-full flex-wrap gap-2">
                            <select
                              aria-label="Delivery partner"
                              className="min-w-36 flex-1 rounded-md border bg-background p-2 text-sm"
                              value={assignment[o.id] ?? o.courier_id ?? ""}
                              onChange={(e) =>
                                setAssignment((a) => ({ ...a, [o.id]: e.target.value }))
                              }
                            >
                              <option value="">Choose delivery partner</option>
                              {couriers.data?.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                            <Button
                              size="sm"
                              disabled={assign.isPending || !(assignment[o.id] ?? o.courier_id)}
                              onClick={() =>
                                assign.mutate({
                                  order: o.id,
                                  courier: assignment[o.id] ?? o.courier_id!,
                                })
                              }
                            >
                              Assign
                            </Button>
                          </div>
                        )}
                        {next && (
                          <Button
                            variant="outline"
                            disabled={transition.isPending}
                            onClick={() => transition.mutate({ id: o.id, status: next })}
                          >
                            Mark {ORDER_LABELS[next]}
                          </Button>
                        )}
                        {o.payment_method === "cod" && assignable && (
                          <Button
                            variant="outline"
                            disabled={transition.isPending}
                            onClick={() => {
                              if (window.confirm("Cancel this COD order?"))
                                transition.mutate({ id: o.id, status: "cancelled" });
                            }}
                          >
                            Cancel COD
                          </Button>
                        )}
                        {o.status === "awaiting_payment" && (
                          <Button
                            variant="outline"
                            disabled={reconcile.isPending}
                            onClick={() => reconcile.mutate(o.id)}
                          >
                            Reconcile payment
                          </Button>
                        )}
                      </OrderCard>
                    );
                  })}
                </div>
              )}
            </>
          ) : section === "zones" ? (
            <div className="grid gap-6 md:grid-cols-[340px_minmax(0,1fr)]">
              <form
                className="h-fit space-y-3 rounded-2xl border p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveZone.mutate();
                }}
              >
                <h2 className="font-bold">Configure service area</h2>
                <label className="block text-sm">
                  Pincode
                  <Input
                    value={zone.pincode}
                    maxLength={6}
                    inputMode="numeric"
                    required
                    onChange={(e) => setZone((z) => ({ ...z, pincode: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  Area name
                  <Input
                    value={zone.label}
                    required
                    maxLength={100}
                    onChange={(e) => setZone((z) => ({ ...z, label: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  Delivery fee (₹)
                  <Input
                    type="number"
                    min="0"
                    max="1000"
                    step="0.01"
                    value={zone.fee}
                    required
                    onChange={(e) => setZone((z) => ({ ...z, fee: e.target.value }))}
                  />
                </label>
                <label className="block text-sm">
                  Estimated delivery (minutes)
                  <Input
                    type="number"
                    min="10"
                    max="1440"
                    value={zone.eta}
                    required
                    onChange={(e) => setZone((z) => ({ ...z, eta: e.target.value }))}
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={zone.active}
                    onChange={(e) => setZone((z) => ({ ...z, active: e.target.checked }))}
                  />{" "}
                  Accept orders in this area
                </label>
                <Button type="submit" disabled={saveZone.isPending}>
                  Save zone
                </Button>
              </form>
              <div className="space-y-3">
                {zones.isLoading ? (
                  <CommerceMessage>Loading service areas…</CommerceMessage>
                ) : zones.isError ? (
                  <CommerceMessage alert>Unable to load service areas.</CommerceMessage>
                ) : !zones.data?.length ? (
                  <CommerceMessage>
                    No delivery zones yet. Checkout stays disabled until a real pincode is enabled.
                  </CommerceMessage>
                ) : (
                  zones.data.map((z) => (
                    <article
                      key={z.pincode}
                      className="flex justify-between gap-3 rounded-xl border p-3"
                    >
                      <div>
                        <p className="font-semibold">
                          {z.label} · {z.pincode}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatMoney(z.fee_paise)} · {z.eta_minutes} min ·{" "}
                          {z.active ? "Active" : "Disabled"}
                        </p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => editZone(z)}>
                        Edit
                      </Button>
                    </article>
                  ))
                )}
              </div>
            </div>
          ) : (
            <section className="space-y-5">
              <p className="text-sm text-muted-foreground">
                The delivery partner must have a Raipur Deal account. Grant the dedicated delivery
                role only to verified staff.
              </p>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setTerm(search.trim());
                }}
              >
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search account by full name or exact user ID"
                  aria-label="Search delivery partner"
                />
                <Button type="submit" disabled={search.trim().length < 2}>
                  Search
                </Button>
              </form>
              {candidates.isLoading ? (
                <CommerceMessage>Searching accounts…</CommerceMessage>
              ) : candidates.isError ? (
                <CommerceMessage alert>Search failed.</CommerceMessage>
              ) : (
                candidates.data?.map((c) => (
                  <article
                    key={c.id}
                    className="flex flex-wrap justify-between gap-3 rounded-xl border p-3"
                  >
                    <div>
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-xs text-muted-foreground break-all">{c.id}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={c.is_delivery ? "outline" : "default"}
                      disabled={grant.isPending}
                      onClick={() => {
                        if (
                          window.confirm(
                            `${c.is_delivery ? "Remove" : "Grant"} delivery access for ${c.name}?`,
                          )
                        )
                          grant.mutate({ id: c.id, enable: !c.is_delivery });
                      }}
                    >
                      {c.is_delivery ? "Remove access" : "Grant access"}
                    </Button>
                  </article>
                ))
              )}
              <h2 className="font-bold">Active delivery accounts</h2>
              {couriers.isError ? (
                <CommerceMessage alert>Cannot load delivery accounts.</CommerceMessage>
              ) : couriers.data?.length ? (
                couriers.data.map((c) => (
                  <p className="rounded-lg border p-3 text-sm" key={c.id}>
                    {c.name} <span className="text-xs text-muted-foreground">{c.id}</span>
                  </p>
                ))
              ) : (
                <CommerceMessage>No delivery partners enrolled.</CommerceMessage>
              )}
            </section>
          )}
        </>
      )}
    </CommerceShell>
  );
}
