import type { Product } from "./types";
export type CartItem = Product & { qty: number };
export type Cart = { items: CartItem[] };
export const emptyCart: Cart = { items: [] };
export function addProduct(cart: Cart, product: Product): Cart {
  if (
    !Number.isInteger(product.stock_qty) ||
    product.stock_qty < 1 ||
    !Number.isSafeInteger(product.price_paise) ||
    product.price_paise <= 0
  )
    throw new Error("Product is unavailable");
  if (cart.items.length && cart.items[0].merchant_id !== product.merchant_id)
    throw new Error(
      "Your cart is from another store. Complete that order or clear the cart first.",
    );
  const existing = cart.items.find((i) => i.id === product.id);
  if (!existing && cart.items.length >= 40)
    throw new Error("Maximum 40 different products per order");
  const qty = (existing?.qty ?? 0) + 1;
  if (qty > Math.min(product.stock_qty, 99)) throw new Error("Requested quantity is unavailable");
  return {
    items: existing
      ? cart.items.map((i) => (i.id === product.id ? { ...product, qty } : i))
      : [...cart.items, { ...product, qty }],
  };
}
export function setQuantity(cart: Cart, id: string, qty: number): Cart {
  if (!Number.isInteger(qty) || qty < 0) throw new Error("Invalid quantity");
  const existing = cart.items.find((i) => i.id === id);
  if (!existing) return cart;
  if (qty > Math.min(existing.stock_qty, 99)) throw new Error("Requested quantity is unavailable");
  return {
    items:
      qty === 0
        ? cart.items.filter((i) => i.id !== id)
        : cart.items.map((i) => (i.id === id ? { ...i, qty } : i)),
  };
}
export const cartCount = (cart: Cart) => cart.items.reduce((sum, i) => sum + i.qty, 0);
export const cartSubtotal = (cart: Cart) =>
  cart.items.reduce((sum, i) => sum + i.qty * i.price_paise, 0);
export const checkoutLines = (cart: Cart) =>
  cart.items.map(({ id, qty }) => ({ id, qty })).sort((a, b) => a.id.localeCompare(b.id));
export function readCart(raw: string | null): Cart {
  try {
    const v = JSON.parse(raw ?? "null") as Cart;
    if (!v || !Array.isArray(v.items) || v.items.length > 40) return emptyCart;
    if (
      v.items.some(
        (i) =>
          typeof i.id !== "string" ||
          typeof i.merchant_id !== "string" ||
          typeof i.title !== "string" ||
          typeof i.merchant_name !== "string" ||
          !Number.isSafeInteger(i.price_paise) ||
          i.price_paise <= 0 ||
          !Number.isInteger(i.stock_qty) ||
          !Number.isInteger(i.qty) ||
          i.qty < 1 ||
          i.qty > 99 ||
          i.qty > i.stock_qty,
      )
    )
      return emptyCart;
    if (
      new Set(v.items.map((i) => i.id)).size !== v.items.length ||
      new Set(v.items.map((i) => i.merchant_id)).size > 1
    )
      return emptyCart;
    return v;
  } catch {
    return emptyCart;
  }
}
