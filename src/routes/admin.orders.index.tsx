import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatDate, formatMoney, type FulfillmentStatus } from "@/services/api";
import { orderLabel } from "@/lib/order-label";
import { ShoppingBag } from "lucide-react";

export const Route = createFileRoute("/admin/orders/")({ component: OrdersPage });

const FILTERS: { key: "" | FulfillmentStatus; label: string }[] = [
  { key: "", label: "All" }, { key: "NEW", label: "New" }, { key: "PAID", label: "Paid" },
  { key: "PREPARING", label: "Preparing" }, { key: "READY", label: "Ready" }, { key: "COMPLETED", label: "Completed" },
];

function OrdersPage() {
  const [filter, setFilter] = useState<"" | FulfillmentStatus>("");
  const { data: orders = [], isLoading, error } = useQuery({
    queryKey: ["orders", filter], queryFn: () => api.listOrders(filter || undefined), refetchInterval: 30000,
  });

  return (
    <AdminLayout title="Orders">
      <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <ShoppingBag className="h-4 w-4" /> Orders from your website. This list refreshes by itself.
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${filter === f.key ? "bg-primary text-primary-foreground" : "bg-surface-container text-on-surface-variant"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Could not load orders. Please refresh.</div>
      ) : isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-24 w-full rounded-xl" />)}</div>
      ) : orders.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-xl border bg-card p-12 text-center shadow-sm">
          <div className="empty-halo"><span className="material-symbols-outlined" style={{ fontSize: 36 }}>shopping_bag</span></div>
          <p className="text-base font-semibold text-foreground">No orders here yet</p>
          <p className="max-w-xs text-sm text-on-surface-variant">When someone orders from your website, it shows up here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(o => {
            const label = orderLabel(o);
            return (
              <Link key={o.id} to="/admin/orders/$id" params={{ id: o.id }} className="row-in block rounded-xl border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">#{o.number}</span>
                      <span className={label.cls}>{label.text}</span>
                      <span className="chip chip-neutral">{o.paymentStatus === "PAID" ? "Paid" : o.paymentMethod === "ONLINE" ? "Pay online" : "Pay on delivery"}</span>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">{formatDate(o.date)} · {o.customerName} · {o.phone}</div>
                    <div className="mt-2 text-sm">{o.items.map(i => `${i.quantity}× ${i.name}`).join(", ")}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">{o.deliveryType === "PICKUP" ? "Pick-up" : o.deliveryArea}</div>
                    <div className="text-lg font-bold">{formatMoney(o.total)}</div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
