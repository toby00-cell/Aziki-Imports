import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatDate, formatMoney, nameOf, FULFILLMENT_FLOW, FULFILLMENT_LABEL, type FulfillmentStatus } from "@/services/api";
import { OrderStatusBadge } from "./admin.orders";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/orders/$id")({ component: OrderDetailPage });

function OrderDetailPage() {
  const { id } = useParams({ from: "/admin/orders/$id" });
  const qc = useQueryClient();
  const { data: order, isLoading, error } = useQuery({ queryKey: ["order", id], queryFn: () => api.getOrder(id) });

  async function setStatus(status: FulfillmentStatus) {
    try {
      await api.updateOrderFulfillment(id, status);
      qc.invalidateQueries();
      toast.success(`Marked as ${FULFILLMENT_LABEL[status]}`);
    } catch (e) { toast.error((e as Error).message); }
  }

  if (isLoading) return <AdminLayout title="Order"><div className="p-12 text-center text-sm text-muted-foreground">Loading…</div></AdminLayout>;
  if (error || !order) return <AdminLayout title="Order"><div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Order not found.</div></AdminLayout>;

  return (
    <AdminLayout title={`Order #${order.id.toUpperCase()}`}>
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="rounded-xl border bg-card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">#{order.id.toUpperCase()}</h2>
              <div className="text-xs text-muted-foreground">{formatDate(order.date)}</div>
            </div>
            <OrderStatusBadge status={order.fulfillmentStatus} />
          </div>

          <div className="divide-y">
            {order.items.map(i => (
              <div key={i.productId} className="flex items-center justify-between py-3 text-sm">
                <div>{i.quantity}× {nameOf.product(i.productId)}</div>
                <div className="font-medium">{formatMoney(i.price * i.quantity)}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between border-t pt-4 text-base font-bold">
            <span>Total</span><span>{formatMoney(order.total)}</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer</h3>
            <div className="mt-2 space-y-1 text-sm">
              <div className="font-medium">{order.customerName}</div>
              <div className="text-muted-foreground">{order.phone}</div>
              <div className="text-muted-foreground">{order.email}</div>
              <div className="pt-2 text-muted-foreground">{order.address}</div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Update status</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {FULFILLMENT_FLOW.map(s => (
                <Button
                  key={s}
                  size="sm"
                  variant={s === order.fulfillmentStatus ? "default" : "outline"}
                  onClick={() => setStatus(s)}
                >
                  {FULFILLMENT_LABEL[s]}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
