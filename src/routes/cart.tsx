import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2, Package } from "lucide-react";
import { CommerceShell, CommerceMessage } from "@/components/commerce/CommerceShell";
import { useCart } from "@/lib/commerce/use-cart";
import { cartSubtotal } from "@/lib/commerce/cart";
import { formatMoney } from "@/lib/commerce/model";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/cart")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Shopping cart | Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: CartPage,
});
function CartPage() {
  const { cart, quantity, clear } = useCart();
  return (
    <CommerceShell
      title="Your cart"
      subtitle="One store per order keeps pickup and delivery simple."
    >
      {cart.items.length === 0 ? (
        <CommerceMessage>
          Your cart is empty.{" "}
          <Link className="underline" to="/shopping">
            Browse products
          </Link>
          .
        </CommerceMessage>
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{cart.items[0].merchant_name}</h2>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (window.confirm("Remove all items from your cart?")) clear();
                }}
              >
                Clear cart
              </Button>
            </div>
            {cart.items.map((i) => (
              <article key={i.id} className="flex gap-3 rounded-xl border p-3">
                <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
                  {i.cover_image_url ? (
                    <img src={i.cover_image_url} alt={i.title} className="size-full object-cover" />
                  ) : (
                    <Package className="size-8 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{i.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {formatMoney(i.price_paise)} {i.price_unit ?? ""}
                  </p>
                  <div className="mt-2 flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label="Decrease quantity"
                      onClick={() => quantity(i.id, i.qty - 1)}
                    >
                      <Minus className="size-4" />
                    </Button>
                    <span className="w-8 text-center text-sm">{i.qty}</span>
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label="Increase quantity"
                      disabled={i.qty >= Math.min(i.stock_qty, 99)}
                      onClick={() => quantity(i.id, i.qty + 1)}
                    >
                      <Plus className="size-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Remove item"
                      onClick={() => quantity(i.id, 0)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                <strong className="shrink-0">{formatMoney(i.price_paise * i.qty)}</strong>
              </article>
            ))}
          </section>
          <aside className="h-fit rounded-2xl border bg-card p-5">
            <h2 className="text-lg font-bold">Order estimate</h2>
            <div className="mt-4 flex justify-between">
              <span>Items subtotal</span>
              <strong>{formatMoney(cartSubtotal(cart))}</strong>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Current stock, prices and delivery charge will be checked securely before placing the
              order.
            </p>
            <Button asChild className="mt-5 w-full">
              <Link to="/checkout">Choose address & payment</Link>
            </Button>
          </aside>
        </div>
      )}
    </CommerceShell>
  );
}
