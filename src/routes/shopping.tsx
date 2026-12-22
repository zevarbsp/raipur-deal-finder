import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Search, ShoppingBag, Store, MapPin, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { asCommerceClient } from "@/lib/commerce/types";
import { CommerceShell, CommerceMessage } from "@/components/commerce/CommerceShell";
import { useCart } from "@/lib/commerce/use-cart";
import { cartCount, cartSubtotal } from "@/lib/commerce/cart";
import { formatMoney } from "@/lib/commerce/model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export const Route = createFileRoute("/shopping")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Shop local products in Raipur | Raipur Deal" },
      {
        name: "description",
        content:
          "Buy available products from approved local Raipur stores with delivery and cash or online payment.",
      },
    ],
  }),
  component: Shopping,
});
function Shopping() {
  const [search, setSearch] = useState(""),
    [term, setTerm] = useState(""),
    [category, setCategory] = useState("All");
  const { cart, add } = useCart();
  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(search.trim());
      setCategory("All");
    }, 250);
    return () => clearTimeout(t);
  }, [search]);
  const query = useInfiniteQuery({
    queryKey: ["commerce", "catalog", term],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await asCommerceClient(supabase).rpc("commerce_catalog", {
        p_search: term,
        p_merchant: null,
        p_offset: pageParam,
        p_limit: 48,
      });
      if (error) throw error;
      return data ?? [];
    },
    getNextPageParam: (last, all) =>
      last.length === 48 ? all.reduce((n, p) => n + p.length, 0) : undefined,
  });
  const products = query.data?.pages.flat() ?? [];
  const categories = [
    "All",
    ...Array.from(new Set(products.map((p) => p.category).filter((x): x is string => Boolean(x)))),
  ];
  const filtered = category === "All" ? products : products.filter((p) => p.category === category);
  return (
    <CommerceShell
      title="Shop your neighbourhood"
      subtitle="Real products from independent Raipur stores. Delivery availability and fees are confirmed at your saved address."
      back="/"
    >
      <div className="relative mb-5">
        <Search className="absolute left-3 top-3 size-5 text-muted-foreground" />
        <Input
          className="h-12 pl-11"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products, categories or local shops"
          aria-label="Search products"
          maxLength={80}
        />
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map((c) => (
          <Button
            key={c}
            size="sm"
            variant={category === c ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setCategory(c)}
          >
            {c}
          </Button>
        ))}
      </div>
      {query.isLoading ? (
        <CommerceMessage>Loading available products…</CommerceMessage>
      ) : query.isError ? (
        <CommerceMessage alert>
          Shop catalogue could not be loaded.{" "}
          <Button variant="link" onClick={() => query.refetch()}>
            Retry
          </Button>
        </CommerceMessage>
      ) : filtered.length === 0 ? (
        <CommerceMessage>
          No priced, in-stock products are available yet. Try another search, or{" "}
          <Link to="/vendor-commerce" className="underline">
            manage your store products
          </Link>
          .
        </CommerceMessage>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 md:gap-5">
          {filtered.map((p) => (
            <article
              key={p.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card"
            >
              <div className="grid aspect-square place-items-center overflow-hidden bg-muted">
                {p.cover_image_url ? (
                  <img
                    src={p.cover_image_url}
                    alt={p.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Package className="size-12 text-muted-foreground/40" />
                )}
              </div>
              <div className="flex flex-1 flex-col p-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Store className="size-3 shrink-0" />
                  <span className="truncate">{p.merchant_name}</span>
                </div>
                <h2 className="mt-1 line-clamp-2 font-semibold">{p.title}</h2>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3" />
                  {p.area ?? "Raipur"} {p.price_unit && `· ${p.price_unit}`}
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                  <span className="font-bold">{formatMoney(p.price_paise)}</span>
                  <Button size="sm" className="rounded-full" onClick={() => add(p)}>
                    Add
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {query.hasNextPage && (
        <Button
          className="mt-5"
          variant="outline"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? "Loading…" : "Load more"}
        </Button>
      )}
      {cart.items.length > 0 && (
        <div className="sticky bottom-3 z-30 mx-auto mt-8 max-w-xl rounded-2xl bg-foreground p-3 text-background shadow-xl">
          <Link to="/cart" className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <ShoppingBag className="size-5" />
              <span className="text-sm font-semibold">
                {cartCount(cart)} items · {formatMoney(cartSubtotal(cart))}
              </span>
            </div>
            <span className="text-sm font-bold">View cart →</span>
          </Link>
        </div>
      )}
    </CommerceShell>
  );
}
