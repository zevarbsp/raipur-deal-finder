import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  addProduct,
  cartCount,
  cartSubtotal,
  checkoutLines,
  emptyCart,
  readCart,
  setQuantity,
} from "../src/lib/commerce/cart.ts";
import {
  gatewayOrderId,
  internalOrderId,
  gatewayAmountMatches,
  toPaise,
  sellerNext,
  courierNext,
} from "../src/lib/commerce/model.ts";
import {
  cashfreeConfig,
  checkGatewayOrder,
  paymentDecision,
  getOrCreatePayment,
  verifyWebhookSignature,
} from "../src/lib/commerce/cashfree.server.ts";
const id = "00000000-0000-4000-8000-000000000001";
const product = {
  id,
  merchant_id: "store1",
  merchant_name: "Test store",
  title: "Test product",
  price_paise: 12500,
  price_unit: "pack",
  stock_qty: 2,
  cover_image_url: null,
  category: null,
  area: null,
};
const order = {
  id,
  customer_id: "00000000-0000-4000-8000-000000000002",
  total_paise: 12500,
  address_snapshot: { phone: "+919999999999", recipient_name: "Test Buyer" },
  expires_at: new Date(Date.now() + 1800000).toISOString(),
};
const provider = {
  order_id: gatewayOrderId(id),
  order_currency: "INR",
  order_amount: 125,
  order_status: "ACTIVE",
  payment_session_id: "session_test",
};
const env = {
  COMMERCE_CASHFREE_MODE: "sandbox",
  CASHFREE_APP_ID: "test_app",
  CASHFREE_SECRET_KEY: "not-a-real-secret",
  COMMERCE_PUBLIC_ORIGIN: "https://example.com",
};
test("cart add, increment, subtotal and remove", () => {
  let c = addProduct(emptyCart, product);
  c = addProduct(c, product);
  assert.equal(cartCount(c), 2);
  assert.equal(cartSubtotal(c), 25000);
  assert.deepEqual(checkoutLines(c), [{ id, qty: 2 }]);
  assert.deepEqual(setQuantity(c, id, 0), emptyCart);
});
test("cart refuses overselling, unpriced and multiple stores", () => {
  let c = addProduct(emptyCart, product);
  c = addProduct(c, product);
  assert.throws(() => addProduct(c, product), /unavailable/);
  assert.throws(
    () => addProduct(c, { ...product, id: "other", merchant_id: "store2" }),
    /another store/,
  );
  assert.throws(() => addProduct(emptyCart, { ...product, price_paise: 0 }), /unavailable/);
  assert.throws(() => setQuantity(c, id, 3), /unavailable/);
});
test("cart rejects corrupted stored quantities and duplicate products", () => {
  assert.deepEqual(readCart("{broken"), emptyCart);
  assert.deepEqual(readCart(JSON.stringify({ items: [{ ...product, qty: -1 }] })), emptyCart);
  assert.deepEqual(
    readCart(
      JSON.stringify({
        items: [
          { ...product, qty: 1 },
          { ...product, qty: 1 },
        ],
      }),
    ),
    emptyCart,
  );
  assert.equal(cartCount(readCart(JSON.stringify(addProduct(emptyCart, product)))), 1);
});
test("money is exact in paise and invalid inputs fail", () => {
  assert.equal(toPaise("12.05"), 1205);
  assert.equal(toPaise("12.5"), 1250);
  assert.throws(() => toPaise("12.005"));
  assert.throws(() => toPaise("-1"));
  assert.equal(gatewayAmountMatches(125, 12500), true);
  assert.equal(gatewayAmountMatches("125.01", 12500), false);
});
test("gateway config requires explicit mode and trusted HTTPS origin", () => {
  assert.equal(cashfreeConfig({}), null);
  assert.equal(
    cashfreeConfig({ ...env, COMMERCE_PUBLIC_ORIGIN: "https://example.com/wrong" }),
    null,
  );
  assert.equal(cashfreeConfig(env).base, "https://sandbox.cashfree.com/pg");
  assert.equal(
    cashfreeConfig({ ...env, COMMERCE_CASHFREE_MODE: "production" }).base,
    "https://api.cashfree.com/pg",
  );
});
test("provider order ID maps exactly to internal order and validates amount/currency", () => {
  assert.equal(internalOrderId(gatewayOrderId(id)), id);
  assert.equal(internalOrderId("wrong_id"), null);
  assert.equal(checkGatewayOrder(provider, order), provider);
  assert.throws(() => checkGatewayOrder({ ...provider, order_amount: 1 }, order), /match/);
  assert.throws(() => checkGatewayOrder({ ...provider, order_currency: "USD" }, order), /match/);
});
test("only verified and captured successful matching payment can fulfil", () => {
  const paid = { ...provider, order_status: "PAID" },
    payment = {
      order_id: provider.order_id,
      payment_status: "SUCCESS",
      payment_amount: 125,
      payment_currency: "INR",
      is_captured: true,
    };
  assert.equal(paymentDecision(paid, [payment], 12500), "paid");
  assert.equal(paymentDecision(paid, [{ ...payment, payment_amount: 5 }], 12500), "pending");
  assert.equal(paymentDecision(paid, [{ ...payment, is_captured: false }], 12500), "pending");
  assert.equal(paymentDecision(provider, [payment], 12500), "pending");
});
test("expiry only releases when provider is terminal with no pending or successful attempts", () => {
  const expired = { ...provider, order_status: "EXPIRED" };
  assert.equal(paymentDecision(expired, [], 12500), "terminal_unpaid");
  assert.equal(paymentDecision(expired, [{ payment_status: "FAILED" }], 12500), "terminal_unpaid");
  assert.equal(paymentDecision(expired, [{ payment_status: "PENDING" }], 12500), "pending");
  assert.equal(paymentDecision(expired, [{ payment_status: "SUCCESS" }], 12500), "pending");
  assert.equal(paymentDecision(expired, null, 12500), "pending");
});
test("raw Cashfree webhook HMAC exact bytes", async () => {
  const ts = "1700000000000",
    raw = '{"data":{"amount":125.00}}';
  const sig = createHmac("sha256", env.CASHFREE_SECRET_KEY)
    .update(ts + raw)
    .digest("base64");
  assert.equal(await verifyWebhookSignature(env.CASHFREE_SECRET_KEY, ts, raw, sig), true);
  assert.equal(
    await verifyWebhookSignature(env.CASHFREE_SECRET_KEY, ts, '{"data":{"amount":125}}', sig),
    false,
  );
  assert.equal(await verifyWebhookSignature("wrong", ts, raw, sig), false);
});
test("Cashfree create request has exact server amount and idempotency; existing order reused", async () => {
  let calls = [];
  const config = cashfreeConfig(env);
  const mocked = async (url, init) => {
    calls.push([url, init]);
    return calls.length === 1
      ? new Response("{}", { status: 404 })
      : new Response(JSON.stringify(provider), { status: 200 });
  };
  const result = await getOrCreatePayment(config, order, mocked);
  assert.equal(result.payment_session_id, "session_test");
  assert.equal(calls.length, 2);
  const body = JSON.parse(calls[1][1].body);
  assert.equal(body.order_amount, 125);
  assert.equal(body.customer_details.customer_phone, "9999999999");
  assert.equal(calls[1][1].headers["x-idempotency-key"], id);
  assert.equal(body.order_meta.notify_url, "https://example.com/api/payments/cashfree");
  calls = [];
  const existing = async (url, init) => {
    calls.push([url, init]);
    return new Response(JSON.stringify(provider));
  };
  await getOrCreatePayment(config, order, existing);
  assert.equal(calls.length, 1);
});
test("vendor and delivery state transitions defined separately", () => {
  assert.equal(sellerNext("placed"), "accepted");
  assert.equal(sellerNext("ready"), undefined);
  assert.equal(courierNext("ready"), "out_for_delivery");
  assert.equal(courierNext("placed"), undefined);
});
