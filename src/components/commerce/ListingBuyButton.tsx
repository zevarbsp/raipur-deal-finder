import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ShoppingCart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { asCommerceClient } from "@/lib/commerce/types";
import { useCart } from "@/lib/commerce/use-cart";
import { Button } from "@/components/ui/button";
export function ListingBuyButton({ id }: { id: string }) {
  const { add, cart } = useCart();
  const query = useQuery({
    queryKey: ["commerce", "catalog", "product", id],
    queryFn: async () => {
      const { data, error } = await asCommerceClient(supabase).rpc("commerce_catalog", {
        p_search: "",
        p_merchant: null,
        p_offset: 0,
        p_limit: 1,
        p_id: id,
      });
      if (error) throw error;
      return data?.[0] ?? null;
    },
    retry: false,
  });
  const product = query.data;
  if (!product) return null;
  const inCart = cart.items.find((i) => i.id === id)?.qty ?? 0;
  return (
    <div className="space-y-2">
      <Button
        className="w-full rounded-full"
        onClick={() => add(product)}
        disabled={inCart >= Math.min(product.stock_qty, 99)}
      >
        <ShoppingCart className="mr-2 size-4" /> Add to cart
      </Button>
      {inCart > 0 && (
        <Button asChild variant="outline" className="w-full rounded-full">
          <Link to="/cart">View cart ({inCart})</Link>
        </Button>
      )}
    </div>
  );
}
