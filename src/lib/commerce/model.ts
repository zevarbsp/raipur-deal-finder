export const formatMoney = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
export const toPaise = (rupees: string | number): number => {
  const s = String(rupees).trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s))
    throw new Error("Enter a valid INR amount with up to two decimals");
  const [whole, fraction = ""] = s.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
};
export const ORDER_LABELS: Record<string, string> = {
  awaiting_payment: "Awaiting payment",
  placed: "Order placed",
  accepted: "Accepted",
  packing: "Packing",
  ready: "Ready for pickup",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
export const PAYMENT_LABELS: Record<string, string> = {
  pending: "Payment pending",
  paid: "Prepaid verified",
  cod_due: "Cash on delivery",
  cod_collected: "COD collected",
  expired: "Payment expired",
  cancelled: "Cancelled",
};
export const sellerNext = (status: string) =>
  (({ placed: "accepted", accepted: "packing", packing: "ready" }) as const)[
    status as "placed" | "accepted" | "packing"
  ];
export const courierNext = (status: string) =>
  (({ ready: "out_for_delivery", out_for_delivery: "delivered" }) as const)[
    status as "ready" | "out_for_delivery"
  ];
export const gatewayOrderId = (id: string) => `rdf_${id.replace(/-/g, "")}`;
export function internalOrderId(providerId: string): string | null {
  if (!/^rdf_[a-f0-9]{32}$/i.test(providerId)) return null;
  const a = providerId.slice(4).toLowerCase();
  return `${a.slice(0, 8)}-${a.slice(8, 12)}-${a.slice(12, 16)}-${a.slice(16, 20)}-${a.slice(20)}`;
}
export function gatewayAmountMatches(value: unknown, expected: number) {
  try {
    return (typeof value === "number" || typeof value === "string") && toPaise(value) === expected;
  } catch {
    return false;
  }
}
