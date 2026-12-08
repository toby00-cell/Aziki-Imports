import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatDate, formatMoney, type Order } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { orderLabel } from "@/lib/order-label";

export const Route = createFileRoute("/admin/orders/$id")({ component: OrderPage });

function OrderPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: order, isLoading, error } = useQuery({ queryKey: ["order", id], queryFn: () => api.getOrder(id), refetchInterval: 30000 });
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  async function run(work: () => Promise<Order>, message: string) {
    setBusy(true);
    try {
      const updated = await work();
      qc.setQueryData(["order", id], updated);
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success(message);
      if (updated.refundNeeded) toast.info("This order was paid. Refund the buyer from your Paystack dashboard.", { duration: 12000 });
      setCancelling(false);
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  }

  if (isLoading) return <AdminLayout title="Order"><div className="skeleton h-40 w-full rounded-xl" /></AdminLayout>;
  if (error || !order) return <AdminLayout title="Order"><div className="rounded-xl border bg-card p-6 text-sm">Order not found. <Link to="/admin/orders" className="underline">Back to orders</Link></div></AdminLayout>;

  const label = orderLabel(order);
  const online = order.paymentMethod === "ONLINE";
  const paid = order.paymentStatus === "PAID";
  const open = !order.cancelled && order.fulfillmentStatus !== "COMPLETED";
  const status = order.fulfillmentStatus;
  // The one thing to do next.
  let next: { label: string; run: () => Promise<Order>; done: string } | null = null;
  if (open && !(online && !paid)) {
    if (status === "NEW" || status === "PAID") next = { label: "Start preparing", run: () => api.setOrderStatus(id, "PREPARING"), done: "Marked as preparing" };
    else if (status === "PREPARING") next = { label: order.deliveryType === "PICKUP" ? "Ready for pick-up" : "Ready for delivery", run: () => api.setOrderStatus(id, "READY"), done: "Marked as ready" };
    else if (status === "READY" && paid) next = { label: "Mark completed", run: () => api.setOrderStatus(id, "COMPLETED"), done: "Order completed" };
  }
  const needsPaymentMark = open && !online && !paid && !order.holdExpired;

  return (
    <AdminLayout title={`Order #${order.number}`}>
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"><ArrowLeft className="h-4 w-4" /> All orders</Link>
      <div className="max-w-2xl space-y-4">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className={label.cls}>{label.text}</span>
            <span className="chip chip-neutral">{paid ? "Paid" : online ? "Pay online: not paid" : "Pay on delivery"}</span>
          </div>
          <div className="mt-2 text-xs text-muted-foreground">{formatDate(order.date)}</div>
          {order.stockIssue && <p className="mt-3 rounded-lg bg-warn/20 p-3 text-sm">This order was paid but there isn't enough stock for all of it. Contact the buyer, add stock, or cancel and refund.</p>}
          {order.holdExpired && <p className="mt-3 rounded-lg bg-surface-container p-3 text-sm">The time to hold these items ran out. Accepting it checks stock again.</p>}
          {order.cancelled && <p className="mt-3 text-sm">Cancelled: {order.cancelReason}</p>}
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Buyer</div>
          <div className="mt-1 font-semibold">{order.customerName}</div>
          <a href={`tel:${order.phone}`} className="text-sm underline">{order.phone}</a>
          {order.email && <div className="text-sm text-muted-foreground">{order.email}</div>}
          <div className="mt-3 text-sm">{order.deliveryType === "PICKUP" ? "Pick-up from the shop" : `Delivery to ${order.deliveryArea}: ${order.address}`}</div>
          {order.note && <div className="mt-2 text-sm text-muted-foreground">Note: {order.note}</div>}
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          {order.items.map((i, k) => (
            <div key={k} className="flex justify-between gap-3 py-1 text-sm"><span>{i.quantity} × {i.name}{i.madeToOrder ? " (made to order)" : ""}</span><span>{formatMoney(i.price * i.quantity)}</span></div>
          ))}
          <div className="mt-2 flex justify-between border-t pt-2 text-sm"><span>{order.deliveryType === "PICKUP" ? "Pick-up" : "Delivery"}</span><span>{order.deliveryFee ? formatMoney(order.deliveryFee) : "Free"}</span></div>
          <div className="flex justify-between pt-1 text-base font-bold"><span>Total</span><span>{formatMoney(order.total)}</span></div>
        </div>

        {open && (
          <div className="space-y-3">
            {next && <Button disabled={busy} onClick={() => run(next!.run, next!.done)} className="h-12 w-full bg-accent text-accent-foreground">{next.label}</Button>}
            {needsPaymentMark && <Button disabled={busy} variant="outline" onClick={() => run(() => api.markOrderPaid(id), "Marked as paid")} className="h-12 w-full">Mark as paid</Button>}
            {online && !paid && <p className="text-sm text-muted-foreground">Waiting for the buyer to pay. This updates by itself once Paystack confirms it.</p>}
            {!cancelling ? (
              <Button variant="outline" className="h-11 w-full text-destructive" onClick={() => setCancelling(true)}>Cancel order</Button>
            ) : (
              <div className="space-y-2 rounded-xl border p-3">
                <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Why is it cancelled?" maxLength={300} />
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setCancelling(false)}>Keep order</Button>
                  <Button disabled={busy || !reason.trim()} className="flex-1 bg-destructive text-destructive-foreground" onClick={() => run(() => api.cancelOrder(id, reason.trim()), "Order cancelled")}>Cancel it</Button>
                </div>
                {paid && <p className="text-xs text-muted-foreground">The buyer already paid. You'll need to refund them from your Paystack dashboard.</p>}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
