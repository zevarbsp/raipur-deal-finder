import { asCommerceClient, type Order } from "./types.ts";
import { gatewayAmountMatches, gatewayOrderId, internalOrderId } from "./model.ts";

export type CashfreeMode = "sandbox" | "production";
export type GatewayConfig = {
  mode: CashfreeMode;
  appId: string;
  secret: string;
  origin: string;
  base: string;
};
export function cashfreeConfig(
  env: Record<string, string | undefined> = process.env,
): GatewayConfig | null {
  const mode = env.COMMERCE_CASHFREE_MODE;
  if (mode !== "sandbox" && mode !== "production") return null;
  const appId = env.CASHFREE_APP_ID,
    secret = env.CASHFREE_SECRET_KEY;
  try {
    const url = new URL(env.COMMERCE_PUBLIC_ORIGIN ?? "");
    if (
      !appId ||
      !secret ||
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    )
      return null;
    return {
      mode,
      appId,
      secret,
      origin: url.origin,
      base: mode === "sandbox" ? "https://sandbox.cashfree.com/pg" : "https://api.cashfree.com/pg",
    };
  } catch {
    return null;
  }
}
export class GatewayError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`Payment gateway request failed (${status}). Try again or check payment status.`);
    this.status = status;
  }
}
export type CFOrder = {
  order_id: string;
  order_status: string;
  order_amount: number | string;
  order_currency: string;
  payment_session_id?: string;
};
export type CFPayment = {
  payment_status?: string;
  payment_amount?: number | string;
  payment_currency?: string;
  order_id?: string;
  is_captured?: boolean;
};
export function checkGatewayOrder(
  value: unknown,
  order: Pick<Order, "id" | "total_paise">,
): CFOrder {
  const o = value as CFOrder;
  if (
    !o ||
    o.order_id !== gatewayOrderId(order.id) ||
    o.order_currency !== "INR" ||
    !gatewayAmountMatches(o.order_amount, order.total_paise) ||
    typeof o.order_status !== "string"
  )
    throw new Error("Payment gateway order details do not match. Contact support.");
  return o;
}
export function paymentDecision(
  order: CFOrder,
  payments: unknown,
  total: number,
): "paid" | "terminal_unpaid" | "pending" {
  if (!Array.isArray(payments)) return "pending";
  const p = payments as CFPayment[];
  if (
    order.order_status === "PAID" &&
    p.some(
      (x) =>
        x?.payment_status === "SUCCESS" &&
        x.order_id === order.order_id &&
        x.payment_currency === "INR" &&
        x.is_captured !== false &&
        gatewayAmountMatches(x.payment_amount, total),
    )
  )
    return "paid";
  if (
    ["EXPIRED", "TERMINATED"].includes(order.order_status) &&
    p.every((x) =>
      ["FAILED", "USER_DROPPED", "CANCELLED", "VOID"].includes(x?.payment_status ?? ""),
    )
  )
    return "terminal_unpaid";
  return "pending";
}
export async function verifyWebhookSignature(
  secret: string,
  timestamp: string,
  raw: string,
  signature: string,
): Promise<boolean> {
  if (!/^\d{10,16}$/.test(timestamp) || signature.length > 120) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(timestamp + raw)),
  );
  const actual = btoa(String.fromCharCode(...digest));
  if (actual.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}
async function cfRequest(
  config: GatewayConfig,
  path: string,
  init: RequestInit = {},
  http: typeof fetch = fetch,
) {
  const res = await http(config.base + path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-api-version": "2025-01-01",
      "x-client-id": config.appId,
      "x-client-secret": config.secret,
      ...init.headers,
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new GatewayError(res.status);
  return res.json() as Promise<unknown>;
}
function normalizedPhone(value: string) {
  const phone = value.replace(/\D/g, "");
  const num = phone.length === 12 && phone.startsWith("91") ? phone.slice(2) : phone;
  if (!/^\d{10}$/.test(num))
    throw new Error("Please use a valid 10-digit Indian delivery phone number");
  return num;
}
export async function getOrCreatePayment(
  config: GatewayConfig,
  order: Order,
  http: typeof fetch = fetch,
): Promise<CFOrder> {
  const gatewayId = gatewayOrderId(order.id);
  try {
    return checkGatewayOrder(await cfRequest(config, "/orders/" + gatewayId, {}, http), order);
  } catch (e) {
    if (!(e instanceof GatewayError && e.status === 404)) throw e;
  }
  if (!order.expires_at || new Date(order.expires_at).getTime() <= Date.now())
    throw new Error("This payment session has expired");
  const payload = {
    order_id: gatewayId,
    order_amount: order.total_paise / 100,
    order_currency: "INR",
    customer_details: {
      customer_id: order.customer_id,
      customer_phone: normalizedPhone(order.address_snapshot.phone),
      customer_name: order.address_snapshot.recipient_name.slice(0, 80),
    },
    order_expiry_time: order.expires_at,
    order_meta: {
      return_url: `${config.origin}/orders?order=${order.id}`,
      notify_url: `${config.origin}/api/payments/cashfree`,
    },
  };
  try {
    return checkGatewayOrder(
      await cfRequest(
        config,
        "/orders",
        {
          method: "POST",
          headers: { "x-idempotency-key": order.id },
          body: JSON.stringify(payload),
        },
        http,
      ),
      order,
    );
  } catch (e) {
    if (e instanceof GatewayError && e.status === 409)
      return checkGatewayOrder(await cfRequest(config, "/orders/" + gatewayId, {}, http), order);
    throw e;
  }
}
async function readOrder(orderId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = asCommerceClient(supabaseAdmin);
  const { data, error } = await db
    .from("commerce_orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return { db, order: data };
}
export async function reconcileCashfreeOrder(orderId: string) {
  const { db, order } = await readOrder(orderId);
  if (!order || order.payment_method !== "prepaid") return { status: "not_found" };
  if (order.status !== "awaiting_payment") return { status: order.status };
  let decision: "paid" | "terminal_unpaid" | "pending" = "pending";
  if (!order.gateway_started_at) {
    if (order.expires_at && new Date(order.expires_at).getTime() <= Date.now())
      decision = "terminal_unpaid";
  } else {
    const config = cashfreeConfig();
    if (!config || config.mode !== order.gateway_mode)
      throw new Error("Payment gateway configuration is unavailable or changed. Contact support.");
    const id = gatewayOrderId(order.id);
    const gateway = checkGatewayOrder(await cfRequest(config, "/orders/" + id), order);
    if (["PAID", "EXPIRED", "TERMINATED"].includes(gateway.order_status))
      decision = paymentDecision(
        gateway,
        await cfRequest(config, `/orders/${id}/payments`),
        order.total_paise,
      );
  }
  if (decision === "pending") return { status: order.status };
  // The database row lock prevents duplicate updates and stock releases. Expiry also rechecks initiation state.
  const { data, error } = await db.rpc("commerce_reconcile_payment", {
    p_order: order.id,
    p_paid: decision === "paid",
    p_terminal_unpaid: decision === "terminal_unpaid",
    p_require_unstarted: !order.gateway_started_at,
  });
  if (error) throw new Error(error.message);
  return { status: data ?? order.status };
}
export async function startCashfreeOrder(order: Order) {
  const config = cashfreeConfig();
  if (!config) throw new Error("Prepaid payment is not configured");
  normalizedPhone(order.address_snapshot.phone);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = asCommerceClient(supabaseAdmin);
  const { error } = await db.rpc("commerce_start_payment", {
    p_order: order.id,
    p_mode: config.mode,
  });
  if (error) throw new Error(error.message);
  const result = await getOrCreatePayment(config, order);
  if (result.order_status === "PAID") {
    await reconcileCashfreeOrder(order.id);
    return { sessionId: null, mode: config.mode };
  }
  if (result.order_status !== "ACTIVE" || !result.payment_session_id)
    throw new Error("This payment cannot be continued. Check order status.");
  return { sessionId: result.payment_session_id, mode: config.mode };
}
export async function cashfreeWebhook(request: Request): Promise<Response> {
  const config = cashfreeConfig();
  if (!config) return new Response("Gateway unavailable", { status: 503 });
  if (Number(request.headers.get("content-length") ?? 0) > 64000)
    return new Response("Payload too large", { status: 413 });
  const raw = await request.text();
  if (raw.length > 64000) return new Response("Payload too large", { status: 413 });
  const signature = request.headers.get("x-webhook-signature") ?? "",
    timestamp = request.headers.get("x-webhook-timestamp") ?? "";
  if (!(await verifyWebhookSignature(config.secret, timestamp, raw, signature)))
    return new Response("Invalid signature", { status: 401 });
  let event: unknown;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Invalid payload", { status: 400 });
  }
  const providerId = (event as { data?: { order?: { order_id?: unknown } } })?.data?.order
    ?.order_id;
  const id = typeof providerId === "string" ? internalOrderId(providerId) : null;
  if (!id) return new Response("Ignored", { status: 200 });
  try {
    await reconcileCashfreeOrder(id);
    return new Response("OK", { status: 200 });
  } catch {
    return new Response("Retry later", { status: 503 });
  }
}

export async function reconcileDuePayments(request: Request): Promise<Response> {
  const token = process.env.COMMERCE_RECONCILE_SECRET;
  const received = request.headers.get("authorization") ?? "";
  if (!token || token.length < 32 || received.length !== token.length + 7)
    return new Response("Unauthorized", { status: 401 });
  let difference = 0;
  const expected = "Bearer " + token;
  for (let i = 0; i < expected.length; i++)
    difference |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  if (difference !== 0) return new Response("Unauthorized", { status: 401 });
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = asCommerceClient(supabaseAdmin);
  const { data, error } = await db
    .from("commerce_orders")
    .select("id")
    .eq("status", "awaiting_payment")
    .lte("expires_at", new Date().toISOString())
    .order("expires_at")
    .limit(25);
  if (error) return new Response("Retry later", { status: 503 });
  let reconciled = 0,
    pending = 0,
    errors = 0;
  for (const order of data ?? []) {
    try {
      const result = await reconcileCashfreeOrder(order.id);
      if (result.status === "awaiting_payment") pending++;
      else reconciled++;
    } catch {
      errors++;
    }
  }
  return Response.json({ reconciled, pending, errors }, { status: errors ? 503 : 200 });
}
