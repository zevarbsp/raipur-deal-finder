import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";

export type PaymentMethod = "cod" | "prepaid";
export type OrderStatus =
  | "awaiting_payment"
  | "placed"
  | "accepted"
  | "packing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";
export type PaymentStatus =
  "pending" | "paid" | "cod_due" | "cod_collected" | "expired" | "cancelled";
export type Product = {
  id: string;
  merchant_id: string;
  merchant_name: string;
  title: string;
  price_paise: number;
  price_unit: string | null;
  cover_image_url: string | null;
  category: string | null;
  area: string | null;
  stock_qty: number;
};
export type CartLine = { id: string; qty: number };
export type QuoteLine = CartLine & { title: string; unit_price_paise: number };
export type Quote = {
  merchant_id: string;
  merchant_name: string;
  items: QuoteLine[];
  subtotal_paise: number;
  delivery_paise: number;
  total_paise: number;
  eta_minutes: number;
};
export type AddressSnapshot = {
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  area: string | null;
  city: string;
  state: string;
  pincode: string;
  landmark: string | null;
};
export type Order = {
  id: string;
  customer_id: string;
  merchant_id: string;
  merchant_name: string;
  address_id: string | null;
  address_snapshot: AddressSnapshot;
  checkout_key: string;
  checkout_items: CartLine[];
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  subtotal_paise: number;
  delivery_paise: number;
  total_paise: number;
  courier_id: string | null;
  expires_at: string | null;
  gateway_started_at: string | null;
  gateway_mode: "sandbox" | "production" | null;
  created_at: string;
  updated_at: string;
};
export type OrderItem = {
  id: string;
  order_id: string;
  listing_id: string;
  title: string;
  quantity: number;
  unit_price_paise: number;
};
export type OrderEvent = {
  id: string;
  order_id: string;
  actor_id: string | null;
  status: OrderStatus;
  created_at: string;
};
export type Inventory = {
  listing_id: string;
  stock_qty: number;
  enabled: boolean;
  updated_at: string;
};
export type Zone = {
  pincode: string;
  label: string;
  fee_paise: number;
  active: boolean;
  eta_minutes: number;
};
type Table<T extends Record<string, unknown>> = {
  Row: T;
  Insert: Partial<T>;
  Update: Partial<T>;
  Relationships: [];
};
type Fn<A extends Record<string, unknown>, R> = { Args: A; Returns: R };
export type CommerceDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables" | "Functions"> & {
    Tables: Database["public"]["Tables"] & {
      commerce_inventory: Table<Inventory>;
      commerce_zones: Table<Zone>;
      commerce_orders: Table<Order>;
      commerce_order_items: Table<OrderItem>;
      commerce_order_events: Table<OrderEvent>;
    };
    Functions: Database["public"]["Functions"] & {
      commerce_catalog: Fn<
        {
          p_search: string;
          p_merchant: string | null;
          p_offset: number;
          p_limit: number;
          p_id?: string | null;
        },
        Product[]
      >;
      commerce_admin: Fn<{ uid: string }, boolean>;
      commerce_save_product: Fn<
        {
          p_merchant: string;
          p_listing: string | null;
          p_title: string;
          p_price_paise: number;
          p_unit: string;
          p_stock: number;
          p_enabled: boolean;
          p_image?: string | null;
          p_expected_stock?: number | null;
        },
        string
      >;
      commerce_quote: Fn<{ p_address: string; p_items: Json }, Json>;
      commerce_place_order: Fn<
        {
          p_address: string;
          p_items: Json;
          p_method: PaymentMethod;
          p_key: string;
          p_expected_total: number;
        },
        string
      >;
      commerce_start_payment: Fn<{ p_order: string; p_mode: string }, undefined>;
      commerce_reconcile_payment: Fn<
        {
          p_order: string;
          p_paid: boolean;
          p_terminal_unpaid: boolean;
          p_require_unstarted: boolean;
        },
        string
      >;
      commerce_transition: Fn<
        { p_order: string; p_next: OrderStatus; p_cod_collected: boolean },
        string
      >;
      commerce_assign: Fn<{ p_order: string; p_courier: string }, undefined>;
      commerce_couriers: Fn<Record<string, never>, { id: string; name: string }[]>;
      commerce_find_delivery_candidates: Fn<
        { p_search: string },
        { id: string; name: string; is_delivery: boolean }[]
      >;
      commerce_set_delivery_role: Fn<{ p_user: string; p_grant: boolean }, undefined>;
      commerce_save_zone: Fn<
        { p_pin: string; p_label: string; p_fee: number; p_eta: number; p_active: boolean },
        undefined
      >;
    };
  };
};
export const asCommerceClient = (client: SupabaseClient<Database>) =>
  client as unknown as SupabaseClient<CommerceDatabase>;
