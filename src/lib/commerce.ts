import { supabase } from "@/integrations/supabase/client";

export type Area = { id: string; name: string };
export type Product = {
  id: string; merchant_id: string; name: string; category: string; unit: string;
  image_url: string | null; price_paise: number; mrp_paise: number | null; stock: number;
};
export type CatalogProduct = Product & {
  merchant_name: string; merchant_slug: string; delivery_fee_paise: number; delivery_area_ids: string[];
};
export type ManagedProduct = Product & { active: boolean; revision: number };
export type Store = { id: string; name: string; enabled: boolean; delivery_fee_paise: number; delivery_area_ids: string[] };
export type Status = "pending" | "accepted" | "packing" | "out_for_delivery" | "delivered" | "cancelled";
export type Order = {
  id: string; status: Status; total_paise: number; subtotal_paise: number; delivery_fee_paise: number;
  created_at: string; contact_name: string; phone: string; delivery_address: string;
  merchant_name: string; area_name: string; payment_method: "cod";
  items: { name: string; unit: string; quantity: number; price_paise: number }[];
};
export type Line = { product: CatalogProduct; quantity: number };

type RpcMap = {
  commerce_areas: { args: Record<string, never>; result: Area[] };
  commerce_catalog: { args: { p_area: string | null; p_search: string; p_category: string; p_offset: number }; result: CatalogProduct[] };
  commerce_manage_stores: { args: Record<string, never>; result: Store[] };
  commerce_save_store: { args: { p_merchant: string; p_enabled: boolean; p_fee: number; p_areas: string[] }; result: null };
  commerce_manage_products: { args: { p_merchant: string }; result: ManagedProduct[] };
  commerce_save_product: { args: { p_merchant: string; p_id: string | null; p_revision: number | null;
    p_name: string; p_category: string; p_unit: string; p_image: string | null; p_price: number;
    p_mrp: number | null; p_stock: number; p_active: boolean }; result: string };
  commerce_checkout: { args: { p_request: string; p_merchant: string; p_area: string; p_name: string; p_phone: string;
    p_address: string; p_items: { id: string; quantity: number; price_paise: number }[]; p_expected_total: number }; result: string };
  commerce_orders_for: { args: { p_merchant: string | null }; result: Order[] };
  commerce_order_status: { args: { p_id: string; p_status: Status }; result: null };
};

// Local typed adapter; regenerated Supabase types can later replace this.
export async function commerce<K extends keyof RpcMap>(name: K, args: RpcMap[K]["args"]): Promise<RpcMap[K]["result"]> {
  const client = supabase as unknown as { rpc: (name: string, args: object) => PromiseLike<{ data: unknown; error: { message: string } | null }> };
  const { data, error } = await client.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as RpcMap[K]["result"];
}

export const money = (paise: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2,
}).format(paise / 100);

export const subtotal = (lines: Line[]) => lines.reduce((sum, l) => sum + l.quantity * l.product.price_paise, 0);
export const total = (lines: Line[]) => subtotal(lines) + (lines[0]?.product.delivery_fee_paise ?? 0);
export const STATUS_LABEL: Record<Status, string> = {
  pending: "Awaiting store confirmation", accepted: "Accepted", packing: "Preparing",
  out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled",
};
export const NEXT_STATUS: Partial<Record<Status, Status>> = {
  pending: "accepted", accepted: "packing", packing: "out_for_delivery", out_for_delivery: "delivered",
};
export const CATEGORY_OPTIONS = [
  "Grocery & essentials", "Fruits & vegetables", "Dairy & bakery", "Food & snacks", "Fashion & footwear",
  "Jewellery & accessories", "Electronics", "Beauty & personal care", "Home & kitchen", "Furniture & decor",
  "Books & stationery", "Sports & fitness", "Toys & gifts", "Pet supplies", "Other",
] as const;
export function errorMessage(error: unknown) { return error instanceof Error ? error.message : "Something went wrong. Try again."; }
