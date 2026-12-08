import { FULFILLMENT_LABEL, type Order } from "@/services/api";

export function orderLabel(o: Order): { text: string; cls: string } {
  if (o.cancelled) return { text: "Cancelled", cls: "chip chip-neutral" };
  if (o.stockIssue) return { text: "Needs attention", cls: "chip chip-warn" };
  if (o.fulfillmentStatus === "NEW") {
    if (o.holdExpired) return { text: o.paymentMethod === "ONLINE" ? "Not paid" : "Expired", cls: "chip chip-neutral" };
    return { text: o.paymentMethod === "ONLINE" ? "Waiting for payment" : "New: accept it", cls: "chip chip-primary" };
  }
  const cls = o.fulfillmentStatus === "COMPLETED" ? "chip chip-success" : o.fulfillmentStatus === "READY" ? "chip chip-info" : "chip chip-warn";
  return { text: FULFILLMENT_LABEL[o.fulfillmentStatus], cls };
}
