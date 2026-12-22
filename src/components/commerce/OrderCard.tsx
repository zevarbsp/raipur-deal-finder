import { useState } from "react";
import { toast } from "sonner";
import { commerce, errorMessage, money, NEXT_STATUS, STATUS_LABEL, type Order, type Status } from "@/lib/commerce";

export function OrderCard({ order, manage, refresh }: { order: Order; manage?: boolean; refresh: () => void }) {
  const [busy, setBusy] = useState(false);
  async function change(status: Status) {
    if (status === "cancelled" && !window.confirm("Cancel this order?")) return;
    setBusy(true);
    try { await commerce("commerce_order_status", { p_id: order.id, p_status: status }); refresh(); }
    catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(false); }
  }
  const next = NEXT_STATUS[order.status];
  return (
    <article className="space-y-3 rounded-2xl border border-border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="font-semibold">{order.merchant_name}</p><p className="text-xs text-muted-foreground">#{order.id.slice(0,8)} · {new Date(order.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p></div>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{STATUS_LABEL[order.status]}</span>
      </div>
      <ul className="space-y-1 text-muted-foreground">
        {order.items.map((item, i) => <li key={i} className="flex justify-between gap-2"><span>{item.quantity} × {item.name} ({item.unit})</span><span>{money(item.quantity * item.price_paise)}</span></li>)}
      </ul>
      <div className="flex justify-between border-t border-border pt-2"><span>Delivery</span><span>{money(order.delivery_fee_paise)}</span></div>
      <div className="flex justify-between font-bold"><span>COD total</span><span>{money(order.total_paise)}</span></div>
      <p className="text-muted-foreground">{order.area_name} · {order.delivery_address}</p>
      {manage && <p>{order.contact_name} · <a className="underline" href={"tel:+91" + order.phone}>{order.phone}</a></p>}
      <div className="flex gap-2">
        {manage && next && <button disabled={busy} onClick={() => void change(next)} className="rounded-lg bg-foreground px-3 py-2 text-background font-semibold disabled:opacity-50">{STATUS_LABEL[next]}</button>}
        {(manage ? Boolean(next) : order.status === "pending") && <button disabled={busy} onClick={() => void change("cancelled")} className="rounded-lg border border-border px-3 py-2 disabled:opacity-50">Cancel order</button>}
      </div>
    </article>
  );
}
