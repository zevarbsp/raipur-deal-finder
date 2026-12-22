import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { asCommerceClient } from "./types";
export const prepaidAvailability = createServerFn({ method: "GET" }).handler(async () => {
  const { cashfreeConfig } = await import("./cashfree.server");
  return { enabled: Boolean(cashfreeConfig()) };
});
const CartInput = z.object({
  addressId: z.string().uuid(),
  items: z
    .array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(99) }))
    .min(1)
    .max(40),
  method: z.enum(["cod", "prepaid"]),
  key: z.string().uuid(),
  expectedTotal: z.number().int().positive().max(100000000),
});
export const placeCommerceOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => CartInput.parse(data))
  .handler(async ({ data, context }) => {
    if (data.method === "prepaid") {
      const { cashfreeConfig } = await import("./cashfree.server");
      if (!cashfreeConfig()) throw new Error("Prepaid payment is not available yet. Choose COD.");
    }
    const db = asCommerceClient(context.supabase);
    const result = await db.rpc("commerce_place_order", {
      p_address: data.addressId,
      p_items: data.items,
      p_method: data.method,
      p_key: data.key,
      p_expected_total: data.expectedTotal,
    });
    if (result.error || !result.data)
      throw new Error(result.error?.message ?? "Unable to place order");
    return { orderId: result.data };
  });
const OrderID = z.object({ orderId: z.string().uuid() });
export const startPrepaidPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => OrderID.parse(data))
  .handler(async ({ data, context }) => {
    const db = asCommerceClient(context.supabase);
    const { data: order, error } = await db
      .from("commerce_orders")
      .select("*")
      .eq("id", data.orderId)
      .eq("customer_id", context.userId)
      .maybeSingle();
    if (
      error ||
      !order ||
      order.status !== "awaiting_payment" ||
      order.payment_method !== "prepaid"
    )
      throw new Error("Payment order is not available");
    const { startCashfreeOrder } = await import("./cashfree.server");
    return startCashfreeOrder(order);
  });
export const verifyPrepaidPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => OrderID.parse(data))
  .handler(async ({ data, context }) => {
    const db = asCommerceClient(context.supabase);
    const { data: order, error } = await db
      .from("commerce_orders")
      .select("id,customer_id,payment_method")
      .eq("id", data.orderId)
      .maybeSingle();
    if (error || !order || order.payment_method !== "prepaid")
      throw new Error("Payment order not found");
    if (order.customer_id !== context.userId) {
      const admin = await db.rpc("commerce_admin", { uid: context.userId });
      if (admin.error || !admin.data) throw new Error("Not permitted");
    }
    const { reconcileCashfreeOrder } = await import("./cashfree.server");
    return reconcileCashfreeOrder(order.id);
  });
