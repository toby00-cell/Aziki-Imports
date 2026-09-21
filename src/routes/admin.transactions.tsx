import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatDate, nameOf, getCurrentUser } from "@/services/api";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search } from "lucide-react";

export const Route = createFileRoute("/admin/transactions")({ component: TransactionsPage });

const SOURCE_LABEL: Record<string, string> = {
  MANUAL: "Manual", IMPORT: "Import", ONLINE_ORDER: "Online order", STAFF_REQUEST: "Staff Request — Approved",
};
const SOURCE_CHIP: Record<string, string> = {
  MANUAL: "chip chip-neutral",
  IMPORT: "chip chip-primary",
  ONLINE_ORDER: "chip chip-info",
  STAFF_REQUEST: "chip chip-warn",
};

function TransactionsPage() {
  const { data: transactions = [], isLoading, error } = useQuery({ queryKey: ["allTx"], queryFn: api.allTransactions });
  const { data: allWarehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: api.listWarehouses });
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: api.listProducts });

  const user = getCurrentUser();
  // Staff only see data for warehouses they're assigned to; Owner/Admin sees everything.
  const visibleWarehouseIds = user?.role === "STAFF" ? user.warehouseIds : null;
  const warehouses = useMemo(
    () => visibleWarehouseIds ? allWarehouses.filter(w => visibleWarehouseIds.includes(w.id)) : allWarehouses,
    [allWarehouses, visibleWarehouseIds]
  );

  const [wh, setWh] = useState("ALL");
  const [pr, setPr] = useState("ALL");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const filtered = useMemo(() => transactions.filter(t => {
    if (visibleWarehouseIds && !visibleWarehouseIds.includes(t.warehouseId)) return false;
    if (wh !== "ALL" && t.warehouseId !== wh) return false;
    if (pr !== "ALL" && t.productId !== pr) return false;
    if (q && !(t.reason.toLowerCase().includes(q.toLowerCase()) || nameOf.product(t.productId).toLowerCase().includes(q.toLowerCase()))) return false;
    if (from && t.date < from) return false;
    if (to && t.date > to + "T23:59:59") return false;
    return true;
  }), [transactions, visibleWarehouseIds, wh, pr, q, from, to]);

  return (
    <AdminLayout title="Transaction history">
      <p className="mb-4 text-sm text-muted-foreground">Read-only audit trail. Records cannot be edited or deleted.</p>

      <div className="mb-4 grid gap-2 rounded-xl border bg-card p-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex items-center gap-2 rounded-md border bg-background px-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search reason / product" className="border-0 bg-transparent p-0 shadow-none focus-visible:ring-0" />
        </div>
        <Select value={wh} onValueChange={setWh}>
          <SelectTrigger><SelectValue placeholder="Warehouse" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All warehouses</SelectItem>
            {warehouses.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={pr} onValueChange={setPr}>
          <SelectTrigger><SelectValue placeholder="Product" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All products</SelectItem>
            {products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={from} onChange={e => setFrom(e.target.value)} />
        <Input type="date" value={to} onChange={e => setTo(e.target.value)} />
      </div>

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-10 w-full" />)}
          </div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-destructive">Could not load transactions.</div>
        ) : filtered.length === 0 ? (
          <EmptyTx />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[900px]">
              <thead>
                <tr>
                  <th>Direction</th>
                  <th>Date</th>
                  <th>Warehouse</th>
                  <th>Product</th>
                  <th className="num">Qty</th>
                  <th>Source</th>
                  <th>Reason</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} className="row-in">
                    <td>
                      <span className={t.direction === "IN" ? "chip chip-success" : "chip chip-danger"}>
                        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                          {t.direction === "IN" ? "south_west" : "north_east"}
                        </span>
                        {t.direction}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-xs text-on-surface-variant">{formatDate(t.date)}</td>
                    <td className="font-medium">{nameOf.warehouse(t.warehouseId)}</td>
                    <td>{nameOf.product(t.productId)}</td>
                    <td className="num font-semibold">{t.quantity.toLocaleString()}</td>
                    <td><span className={SOURCE_CHIP[t.source] || "chip chip-neutral"}>{SOURCE_LABEL[t.source] || t.source}</span></td>
                    <td className="min-w-[220px] text-on-surface-variant">
                      <div className="truncate">{t.reason}</div>
                      {t.source === "STAFF_REQUEST" && (
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-foreground/70">
                          {t.receiptImage && (
                            <button type="button" onClick={() => setPreview(t.receiptImage!)} className="overflow-hidden rounded ring-1 ring-outline-variant transition hover:opacity-80">
                              <img src={t.receiptImage} alt="Receipt" className="h-10 w-10 object-cover" />
                            </button>
                          )}
                          <span>Staff: <b>{nameOf.user(t.requestedBy || null)}</b> · Approved by <b>{nameOf.user(t.approvedBy || null)}</b></span>
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs text-on-surface-variant">{nameOf.user(t.recordedBy)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={!!preview} onOpenChange={o => !o && setPreview(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Receipt photo</DialogTitle></DialogHeader>
          {preview && <img src={preview} alt="Receipt" className="max-h-[70vh] w-full rounded-lg object-contain" />}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

function EmptyTx() {
  return (
    <div className="grid place-items-center gap-3 p-12 text-center">
      <div className="empty-halo"><span className="material-symbols-outlined" style={{ fontSize: 36 }}>receipt_long</span></div>
      <div className="text-base font-semibold text-foreground">No transactions yet</div>
      <p className="max-w-sm text-sm text-on-surface-variant">Recorded imports, withdrawals and online orders will appear here as a permanent audit trail.</p>
    </div>
  );
}