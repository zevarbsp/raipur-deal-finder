import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { addProduct, emptyCart, readCart, setQuantity, type Cart } from "./cart";
import type { Product } from "./types";
const KEY = "raipur-deal-commerce-cart-v1";
let cachedRaw: string | null = null;
let cached: Cart = emptyCart;
const listeners = new Set<() => void>();
function read() {
  if (typeof window === "undefined") return emptyCart;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cached = readCart(raw);
    }
  } catch {
    /* local storage may be blocked */
  }
  return cached;
}
function write(cart: Cart) {
  cached = cart;
  try {
    cachedRaw = JSON.stringify(cart);
    localStorage.setItem(KEY, cachedRaw);
  } catch {
    /* in-memory cart still usable */
  }
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}
export function useCart() {
  const cart = useSyncExternalStore(subscribe, read, () => emptyCart);
  return {
    cart,
    add: (p: Product) => {
      try {
        write(addProduct(read(), p));
        toast.success("Added to your cart");
      } catch (e) {
        toast.error((e as Error).message);
      }
    },
    quantity: (id: string, q: number) => {
      try {
        write(setQuantity(read(), id, q));
      } catch (e) {
        toast.error((e as Error).message);
      }
    },
    clear: () => write(emptyCart),
  };
}
