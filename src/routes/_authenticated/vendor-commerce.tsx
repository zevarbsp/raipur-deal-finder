import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { asCommerceClient, type OrderStatus } from "@/lib/commerce/types";
import { formatMoney, toPaise, sellerNext, ORDER_LABELS } from "@/lib/commerce/model";
import { fetchCommerceOrders } from "@/lib/commerce/order-queries";
import { CommerceShell, CommerceMessage } from "@/components/commerce/CommerceShell";
import { OrderCard } from "@/components/commerce/OrderCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MERCHANT_MEDIA_BUCKET,
  MERCHANT_MEDIA_SIGNED_TTL,
  MERCHANT_IMAGE_MAX_BYTES,
  MERCHANT_IMAGE_MIME,
} from "@/lib/shops";
export const Route = createFileRoute("/_authenticated/vendor-commerce")({
  head: () => ({
    meta: [
      { title: "Vendor commerce | Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: VendorCommerce,
});
const empty = {
  id: null as string | null,
  title: "",
  price: "",
  unit: "",
  stock: "0",
  enabled: false,
  image: "",
  expectedStock: null as number | null,
};
function VendorCommerce() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const db = asCommerceClient(supabase);
  const [store, setStore] = useState(""),
    [tab, setTab] = useState<"products" | "orders">("products"),
    [form, setForm] = useState(empty),
    [uploading, setUploading] = useState(false);
  const stores = useQuery({
    queryKey: ["commerce", "vendor", "stores", user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("merchants")
        .select("id,name")
        .eq("owner_user_id", user.id)
        .eq("status", "approved")
        .eq("is_published", true)
        .eq("is_demo", false)
        .is("deleted_at", null)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
  const merchant = store || stores.data?.[0]?.id || "";
  const ids = stores.data?.map((s) => s.id) ?? [];
  const products = useQuery({
    queryKey: ["commerce", "vendor", "products", user.id, merchant],
    enabled: Boolean(merchant),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listings")
        .select("id,title,price,price_unit,cover_image_url,status,is_published")
        .eq("merchant_id", merchant)
        .eq("type", "product")
        .eq("is_demo", false)
        .is("deleted_at", null)
        .order("updated_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      const items = data ?? [];
      if (!items.length) return [];
      const inv = await db
        .from("commerce_inventory")
        .select("*")
        .in(
          "listing_id",
          items.map((i) => i.id),
        );
      if (inv.error) throw inv.error;
      return items.map((i) => ({ ...i, inventory: inv.data?.find((x) => x.listing_id === i.id) }));
    },
  });
  const orders = useQuery({
    queryKey: ["commerce", "orders", "vendor", user.id, ids],
    enabled: ids.length > 0 && tab === "orders",
    queryFn: () => fetchCommerceOrders({ merchants: ids }),
    refetchInterval: 30000,
  });
  const save = useMutation({
    mutationFn: async () => {
      const price = form.price.trim() ? toPaise(form.price) : 0,
        stock = Number(form.stock);
      if (!form.title.trim() || !Number.isInteger(stock) || stock < 0 || stock > 1000000)
        throw new Error("Enter valid product details and stock");
      if (form.image && !/^https:\/\//.test(form.image))
        throw new Error("Image URL must use HTTPS");
      const { error } = await db.rpc("commerce_save_product", {
        p_merchant: merchant,
        p_listing: form.id,
        p_title: form.title,
        p_price_paise: price,
        p_unit: form.unit,
        p_stock: stock,
        p_enabled: form.enabled,
        p_image: form.image.trim() || null,
        p_expected_stock: form.expectedStock,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Product saved");
      setForm(empty);
      qc.invalidateQueries({ queryKey: ["commerce", "vendor", "products"] });
      qc.invalidateQueries({ queryKey: ["commerce", "catalog"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const { error } = await db.rpc("commerce_transition", {
        p_order: id,
        p_next: status,
        p_cod_collected: false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Order updated");
      qc.invalidateQueries({ queryKey: ["commerce", "orders"] });
      qc.invalidateQueries({ queryKey: ["commerce", "vendor", "products"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const upload = async (file: File) => {
    if (
      !MERCHANT_IMAGE_MIME.includes(file.type as (typeof MERCHANT_IMAGE_MIME)[number]) ||
      file.size > MERCHANT_IMAGE_MAX_BYTES
    ) {
      toast.error("Use JPEG, PNG, WebP or AVIF under 3MB");
      return;
    }
    setUploading(true);
    try {
      const extension = file.type.split("/")[1].replace("jpeg", "jpg");
      const path = `${user.id}/${merchant}/product-${crypto.randomUUID()}.${extension}`;
      const bucket = supabase.storage.from(MERCHANT_MEDIA_BUCKET);
      const result = await bucket.upload(path, file, { contentType: file.type, upsert: false });
      if (result.error) throw result.error;
      const signed = await bucket.createSignedUrl(path, MERCHANT_MEDIA_SIGNED_TTL);
      if (signed.error) throw signed.error;
      setForm((f) => ({ ...f, image: signed.data.signedUrl }));
      toast.success("Image ready — save the product");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };
  return (
    <CommerceShell
      title="Vendor commerce"
      subtitle="List products, set selling price and stock, and prepare confirmed orders."
      back="/vendor"
    >
      {stores.isLoading ? (
        <CommerceMessage>Loading your approved stores…</CommerceMessage>
      ) : stores.isError ? (
        <CommerceMessage alert>
          Unable to load stores.{" "}
          <Button variant="link" onClick={() => stores.refetch()}>
            Retry
          </Button>
        </CommerceMessage>
      ) : !ids.length ? (
        <CommerceMessage>
          No approved, published store yet.{" "}
          <Link to="/vendor" className="underline">
            Register or manage your business
          </Link>
          .
        </CommerceMessage>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            <Button
              variant={tab === "products" ? "default" : "outline"}
              onClick={() => setTab("products")}
            >
              Products & stock
            </Button>
            <Button
              variant={tab === "orders" ? "default" : "outline"}
              onClick={() => setTab("orders")}
            >
              Orders
            </Button>
          </div>
          {tab === "products" ? (
            <>
              <label className="mb-4 block max-w-sm text-sm font-semibold">
                Store
                <select
                  disabled={uploading || save.isPending}
                  className="mt-1 block w-full rounded-md border bg-background p-2"
                  value={merchant}
                  onChange={(e) => {
                    setStore(e.target.value);
                    setForm(empty);
                  }}
                >
                  {stores.data?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
                <form
                  className="h-fit space-y-3 rounded-2xl border bg-card p-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save.mutate();
                  }}
                >
                  <h2 className="font-bold">{form.id ? "Edit product" : "Add product"}</h2>
                  <label className="block text-sm">
                    Product name
                    <Input
                      value={form.title}
                      required
                      maxLength={120}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-sm">
                      Price (₹)
                      <Input
                        type="number"
                        min="0"
                        max="1000000"
                        step="0.01"
                        placeholder="Not priced"
                        value={form.price}
                        onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                      />
                    </label>
                    <label className="text-sm">
                      Sellable stock
                      <Input
                        type="number"
                        min="0"
                        max="1000000"
                        step="1"
                        required
                        value={form.stock}
                        onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                      />
                    </label>
                  </div>
                  <label className="block text-sm">
                    Unit / pack size
                    <Input
                      value={form.unit}
                      placeholder="1 kg, 500 ml, piece"
                      maxLength={40}
                      onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    />
                  </label>
                  <label className="block text-sm">
                    Product photo
                    <input
                      type="file"
                      accept={MERCHANT_IMAGE_MIME.join(",")}
                      className="mt-1 block w-full text-sm"
                      disabled={uploading}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void upload(f);
                      }}
                    />
                  </label>
                  {form.image && (
                    <img
                      src={form.image}
                      alt="Product preview"
                      className="h-24 w-24 rounded-lg object-cover"
                    />
                  )}
                  <label className="block text-sm">
                    Or image URL
                    <Input
                      value={form.image}
                      type="url"
                      placeholder="https://…"
                      onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.enabled}
                      onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                    />{" "}
                    Offer for online purchase
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Products require a valid price, positive sellable stock and approval before
                    appearing in the shopping catalogue.
                  </p>
                  <div className="flex gap-2">
                    <Button type="submit" disabled={save.isPending || uploading}>
                      {uploading ? "Uploading…" : save.isPending ? "Saving…" : "Save product"}
                    </Button>
                    {form.id && (
                      <Button type="button" variant="outline" onClick={() => setForm(empty)}>
                        New
                      </Button>
                    )}
                  </div>
                </form>
                <div className="space-y-2">
                  <h2 className="font-bold">Store products</h2>
                  {products.isLoading ? (
                    <CommerceMessage>Loading products…</CommerceMessage>
                  ) : products.isError ? (
                    <CommerceMessage alert>
                      Could not load products.{" "}
                      <Button variant="link" onClick={() => products.refetch()}>
                        Retry
                      </Button>
                    </CommerceMessage>
                  ) : !products.data?.length ? (
                    <CommerceMessage>No products yet. Add your first product.</CommerceMessage>
                  ) : (
                    products.data.map((p) => (
                      <article
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold">{p.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.price && p.price > 0
                              ? formatMoney(Math.round(p.price * 100))
                              : "No price"}{" "}
                            · {p.inventory?.stock_qty ?? 0} available ·{" "}
                            {p.inventory?.enabled &&
                            p.price &&
                            p.inventory.stock_qty > 0 &&
                            p.status === "approved" &&
                            p.is_published
                              ? "Online"
                              : "Hidden"}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setForm({
                              id: p.id,
                              title: p.title,
                              price: p.price ? String(p.price) : "",
                              unit: p.price_unit ?? "",
                              stock: String(p.inventory?.stock_qty ?? 0),
                              enabled: p.inventory?.enabled ?? false,
                              image: p.cover_image_url ?? "",
                              expectedStock: p.inventory?.stock_qty ?? null,
                            })
                          }
                        >
                          Edit
                        </Button>
                      </article>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              {orders.isLoading ? (
                <CommerceMessage>Loading orders…</CommerceMessage>
              ) : orders.isError ? (
                <CommerceMessage alert>
                  Could not load orders.{" "}
                  <Button variant="link" onClick={() => orders.refetch()}>
                    Retry
                  </Button>
                </CommerceMessage>
              ) : !orders.data?.length ? (
                <CommerceMessage>No orders yet.</CommerceMessage>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {orders.data.map((o) => {
                    const next = sellerNext(o.status);
                    return (
                      <OrderCard key={o.id} order={o} showAddress>
                        {next && (
                          <Button
                            disabled={updateStatus.isPending}
                            onClick={() => updateStatus.mutate({ id: o.id, status: next })}
                          >
                            Mark {ORDER_LABELS[next]}
                          </Button>
                        )}
                        {o.payment_method === "cod" &&
                          ["placed", "accepted", "packing", "ready"].includes(o.status) && (
                            <Button
                              variant="outline"
                              disabled={updateStatus.isPending}
                              onClick={() => {
                                if (window.confirm("Cancel this COD order?"))
                                  updateStatus.mutate({ id: o.id, status: "cancelled" });
                              }}
                            >
                              Cancel COD
                            </Button>
                          )}
                        {o.status === "ready" && (
                          <span className="text-xs text-muted-foreground">
                            {o.courier_id
                              ? "Delivery partner assigned"
                              : "Waiting for delivery assignment"}
                          </span>
                        )}
                      </OrderCard>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </>
      )}
    </CommerceShell>
  );
}
