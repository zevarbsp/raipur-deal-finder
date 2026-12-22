import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ShoppingBag, Store, ArrowLeft, Package, UserRound } from "lucide-react";
import { useCart } from "@/lib/commerce/use-cart";
import { cartCount } from "@/lib/commerce/cart";
export function CommerceShell({
  title,
  subtitle,
  children,
  back = "/shopping",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  back?: "/shopping" | "/" | "/vendor" | "/account" | "/admin" | "/cart";
}) {
  const { cart } = useCart();
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-6">
          <Link to="/" className="flex items-baseline gap-1 font-bold tracking-tight text-xl">
            Raipur <span className="font-serif italic text-accent">Deal</span>
          </Link>
          <nav
            className="flex items-center gap-3 text-sm font-medium sm:gap-5"
            aria-label="Shopping navigation"
          >
            <Link to="/shopping" className="inline-flex items-center gap-1" aria-label="Shop">
              <Store className="size-5" />
              <span className="hidden sm:inline">Shop</span>
            </Link>
            <Link
              to="/orders"
              search={{ order: undefined }}
              className="inline-flex items-center gap-1"
              aria-label="Orders"
            >
              <Package className="size-5" />
              <span className="hidden sm:inline">Orders</span>
            </Link>
            <Link
              to="/cart"
              className="inline-flex items-center gap-1 rounded-full border px-3 py-2"
              aria-label={`Cart, ${cartCount(cart)} items`}
            >
              <ShoppingBag className="size-5" />
              <span>{cartCount(cart)}</span>
            </Link>
            <Link to="/account" aria-label="Account">
              <UserRound className="size-5" />
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-10">
        <Link to={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="size-4" /> Back
        </Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </main>
    </div>
  );
}
export function CommerceMessage({
  children,
  alert = false,
}: {
  children: ReactNode;
  alert?: boolean;
}) {
  return (
    <div
      role={alert ? "alert" : undefined}
      className={`rounded-xl border p-4 text-sm ${alert ? "border-destructive/40 text-destructive" : "bg-muted/30 text-muted-foreground"}`}
    >
      {children}
    </div>
  );
}
