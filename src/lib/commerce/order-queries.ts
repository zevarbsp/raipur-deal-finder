import { supabase } from "@/integrations/supabase/client";
import { asCommerceClient, type Order } from "./types";
import type { OrderWithItems } from "@/components/commerce/OrderCard";
export async function fetchCommerceOrders(options: {
  customer?: string;
  merchants?: string[];
  courier?: string;
  admin?: boolean;
}): Promise<OrderWithItems[]> {
  const db = asCommerceClient(supabase);
  let query = db
    .from("commerce_orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (options.customer) query = query.eq("customer_id", options.customer);
  else if (options.merchants) {
    if (!options.merchants.length) return [];
    query = query
      .in("merchant_id", options.merchants)
      .neq("status", "awaiting_payment")
      .neq("payment_status", "expired");
  } else if (options.courier) query = query.eq("courier_id", options.courier);
  else if (!options.admin) return [];
  const { data, error } = await query;
  if (error) throw error;
  const orders = (data ?? []) as Order[];
  if (!orders.length) return [];
  const items = await db
    .from("commerce_order_items")
    .select("*")
    .in(
      "order_id",
      orders.map((o) => o.id),
    );
  if (items.error) throw items.error;
  return orders.map((o) => ({
    ...o,
    items: (items.data ?? []).filter((i) => i.order_id === o.id),
  }));
}
