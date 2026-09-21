import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, getCurrentUser } from "@/services/api";
import { ChevronLeft, MapPin } from "lucide-react";

export const Route = createFileRoute("/admin/warehouses/$id")({ component: WarehouseDetail });

function WarehouseDetail() {
  const { id } = Route.useParams();
  const { data: warehouse } = useQuery({ queryKey: ["warehouse", id], queryFn: () => api.getWarehouse(id) });
  const { data: rows = [] } = useQuery({ queryKey: ["warehouseInv", id], queryFn: () => api.warehouseInventory(id) });
  const isOwner = getCurrentUser()?.role === "OWNER_ADMIN";

  return (
    <AdminLayout title={warehouse?.name || "Warehouse"}>
      <Link to="/admin/warehouses" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" /> All warehouses
      </Link>
      {warehouse && (
        <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4" /> {warehouse.location}
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border bg-card">
        <div className={`hidden gap-3 border-b bg-muted/50 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:grid ${isOwner ? "grid-cols-[minmax(0,2fr)_1fr_1fr_1fr]" : "grid-cols-[minmax(0,2fr)_1fr_1fr]"}`}>
          <div>Product</div><div>Unit</div>{isOwner && <div>Price</div>}<div className="text-right">On hand</div>
        </div>
        <ul className="divide-y">
          {rows.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">No stock in this warehouse.</li>}
          {rows.map(r => (
            <li key={r.product.id} className={`grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-3 text-sm ${isOwner ? "sm:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr]" : "sm:grid-cols-[minmax(0,2fr)_1fr_1fr]"}`}>
              <div className="min-w-0">
                <div className="truncate font-medium">{r.product.name}</div>
                <div className="text-xs text-muted-foreground sm:hidden">{r.product.unit}{isOwner ? ` · ${formatMoney(r.product.price)}` : ""}</div>
              </div>
              <div className="hidden text-muted-foreground sm:block">{r.product.unit}</div>
              {isOwner && <div className="hidden sm:block">{formatMoney(r.product.price)}</div>}
              <div className="text-right font-bold">{r.quantity.toLocaleString()}</div>
            </li>
          ))}
        </ul>
      </div>
    </AdminLayout>
  );
}
