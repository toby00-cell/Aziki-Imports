import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatDate, formatMoney, nameOf, FULFILLMENT_FLOW, FULFILLMENT_LABEL, type FulfillmentStatus } from "@/services/api";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/orders")({ component: OrdersPage });

function statusBadgeClass(s: FulfillmentStatus) {
  switch (s) {
    case "PAID": return "chip chip-primary";
    case "PREPARING": return "chip chip-warn";
    case "READY": return "chip chip-info";
    case "COMPLETED": return "chip chip-success";
  }
}

export function OrderStatusBadge({ status }: { status: FulfillmentStatus }) {
  return <span className={statusBadgeClass(status)}>{FULFILLMENT_LABEL[status]}</span>;
}


function OrdersPage() {
  const qc = useQueryClient();
  const { data: orders = [], isLoading, error } = useQuery({ queryKey: ["orders"], queryFn: api.listOrders });

  async function updateStatus(id: string, status: FulfillmentStatus) {
    try {
      await api.updateOrderFulfillment(id, status);
      qc.invalidateQueries({ queryKey: ["orders"] });
      toast.success(`Marked as ${FULFILLMENT_LABEL[status]}`);
    } catch (e) { toast.error((e as Error).message); }
  }

  if (error) return <AdminLayout title="Orders"><div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Could not load orders. Please refresh.</div></AdminLayout>;

  return (
    <AdminLayout title="Orders">
      <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <ShoppingBag className="h-4 w-4" /> Move each paid order through the fulfillment flow.
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-24 w-full rounded-xl" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-xl border bg-card p-12 text-center shadow-sm">
          <div className="empty-halo"><span className="material-symbols-outlined" style={{ fontSize: 36 }}>shopping_bag</span></div>
          <p className="text-base font-semibold text-foreground">No orders yet</p>
          <p className="max-w-xs text-sm text-on-surface-variant">Once customers check out on the storefront, their orders will appear here for you to fulfill.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(o => (
            <div key={o.id} className="row-in rounded-xl border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Link to="/admin/orders/$id" params={{ id: o.id }} className="font-semibold hover:underline">
                      #{o.id.toUpperCase()}
                    </Link>
                    <OrderStatusBadge status={o.fulfillmentStatus} />
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {formatDate(o.date)} · {o.customerName} · {o.phone}
                  </div>
                  <div className="mt-2 text-sm">
                    {o.items.map(i => `${i.quantity}× ${nameOf.product(i.productId)}`).join(", ")}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Total</div>
                    <div className="text-lg font-bold">{formatMoney(o.total)}</div>
                  </div>
                  <Select value={o.fulfillmentStatus} onValueChange={(v: FulfillmentStatus) => updateStatus(o.id, v)}>
                    <SelectTrigger className="w-[220px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {FULFILLMENT_FLOW.map(s => (
                        <SelectItem key={s} value={s}>{FULFILLMENT_LABEL[s]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
