import type { ReactNode } from "react";
import { formatMoney, ORDER_LABELS, PAYMENT_LABELS } from "@/lib/commerce/model";
import type { Order, OrderItem } from "@/lib/commerce/types";
export type OrderWithItems = Order & { items: OrderItem[] };
export function OrderCard({
  order,
  children,
  highlight = false,
  showAddress = false,
}: {
  order: OrderWithItems;
  children?: ReactNode;
  highlight?: boolean;
  showAddress?: boolean;
}) {
  const a = order.address_snapshot;
  const active = order.status !== "cancelled" && order.status !== "awaiting_payment";
  const steps = ["placed", "accepted", "packing", "ready", "out_for_delivery", "delivered"];
  const index = steps.indexOf(order.status);
  return (
    <article
      className={`rounded-2xl border bg-card p-4 sm:p-5 ${highlight ? "ring-2 ring-accent" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold">{order.merchant_name}</h3>
          <p className="text-xs text-muted-foreground">
            #{order.id.slice(0, 8).toUpperCase()} ·{" "}
            {new Date(order.created_at).toLocaleString("en-IN")}
          </p>
        </div>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
          {ORDER_LABELS[order.status]}
        </span>
      </div>
      <ul className="my-4 space-y-1 text-sm">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-3">
            <span>
              {i.title} × {i.quantity}
            </span>
            <span>{formatMoney(i.unit_price_paise * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <div>
          <p className="text-xs text-muted-foreground">
            Delivery {formatMoney(order.delivery_paise)}
          </p>
          <p className="font-bold">{formatMoney(order.total_paise)}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs ${order.payment_status === "paid" || order.payment_status === "cod_collected" ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"}`}
        >
          {PAYMENT_LABELS[order.payment_status]}
        </span>
      </div>
      {active && (
        <div
          className="mt-4 flex gap-1"
          role="img"
          aria-label={`Order progress: ${ORDER_LABELS[order.status]}`}
        >
          {steps.map((s, i) => (
            <div
              key={s}
              className={`h-2 flex-1 rounded-full ${i <= index ? "bg-emerald-600" : "bg-muted"}`}
              title={ORDER_LABELS[s]}
            />
          ))}
        </div>
      )}
      {showAddress && (
        <div className="mt-4 rounded-lg bg-muted/40 p-3 text-sm">
          <p className="font-semibold">Delivery to {a.recipient_name}</p>
          <p className="text-muted-foreground">
            {a.line1} {a.line2}, {a.area}, {a.city}, {a.pincode}{" "}
            {a.landmark ? `· ${a.landmark}` : ""}
          </p>
          <a className="underline" href={`tel:${a.phone.replace(/[^+\d]/g, "")}`}>
            {a.phone}
          </a>
        </div>
      )}
      {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
    </article>
  );
}
