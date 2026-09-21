import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, getCurrentUser, type Allocation } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/imports")({ component: ImportsPage });

function ImportsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: api.listProducts });
  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: api.listWarehouses });
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [supplierRef, setSupplierRef] = useState("");
  const [rows, setRows] = useState<Allocation[]>([{ productId: "", warehouseId: "", quantity: 0 }]);
  const [submitting, setSubmitting] = useState(false);
  const user = getCurrentUser();

  useEffect(() => {
    if (user && user.role !== "OWNER_ADMIN") { toast.error("Owner only"); navigate({ to: "/admin" }); }
  }, [user, navigate]);

  function update(i: number, patch: Partial<Allocation>) {
    setRows(rows.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  }
  function addRow() { setRows([...rows, { productId: "", warehouseId: "", quantity: 0 }]); }
  function removeRow(i: number) { setRows(rows.filter((_, idx) => idx !== i)); }

  const totalUnits = rows.reduce((s, r) => s + (Number(r.quantity) || 0), 0);

  async function submit() {
    if (!supplierRef.trim()) { toast.error("Enter a supplier reference"); return; }
    if (rows.some(r => !r.productId || !r.warehouseId || r.quantity <= 0)) { toast.error("Complete every row"); return; }
    setSubmitting(true);
    try {
      await api.recordImport(supplierRef.trim(), rows, user!.id);
      qc.invalidateQueries();
      toast.success(`Shipment ${supplierRef} recorded`);
      navigate({ to: "/admin/transactions" });
    } finally { setSubmitting(false); }
  }

  return (
    <AdminLayout title="Record import">
      <p className="mb-6 text-sm text-on-surface-variant">Log a new shipment and split its contents across your warehouses.</p>

      <div className="space-y-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
        {/* Section 1: shipment details */}
        <section>
          <div className="section-header">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>local_shipping</span>
            Shipment details
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="flex items-center gap-1.5"><span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>event</span> Date</Label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1.5 h-11" />
            </div>
            <div>
              <Label className="flex items-center gap-1.5"><span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>tag</span> Supplier reference</Label>
              <Input value={supplierRef} onChange={e => setSupplierRef(e.target.value)} placeholder="SUP-2409" className="mt-1.5 h-11" />
            </div>
          </div>
        </section>

        {/* Section 2: allocations */}
        <section>
          <div className="section-header">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>inventory_2</span>
            Warehouse allocations
          </div>
          <div className="space-y-3">
            {rows.map((r, i) => (
              <div key={i} className="row-in grid gap-2 rounded-lg border bg-surface-container-low/60 p-3 sm:grid-cols-[1fr_1fr_120px_auto] sm:items-end">
                <div>
                  <Label className="text-xs">Product</Label>
                  <Select value={r.productId} onValueChange={v => update(i, { productId: v })}>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Choose product" /></SelectTrigger>
                    <SelectContent>{products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Warehouse</Label>
                  <Select value={r.warehouseId} onValueChange={v => update(i, { warehouseId: v })}>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Choose warehouse" /></SelectTrigger>
                    <SelectContent>{warehouses.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Quantity</Label>
                  <Input type="number" min={1} value={r.quantity || ""} onChange={e => update(i, { quantity: Number(e.target.value) })} className="h-11 tabular" />
                </div>
                <Button variant="ghost" size="icon" onClick={() => removeRow(i)} disabled={rows.length === 1} className="justify-self-end text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          <Button variant="outline" onClick={addRow} className="mt-3 h-10"><Plus className="mr-1 h-4 w-4" /> Add another row</Button>
        </section>

        {/* Section 3: submit */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-surface-container-low/60 p-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">Total to import</div>
            <div className="hero-num" style={{ fontSize: 32 }}>{totalUnits.toLocaleString()} <span className="text-sm font-medium text-on-surface-variant">units</span></div>
          </div>
          <Button
            onClick={submit}
            disabled={submitting}
            className="h-12 bg-accent px-8 text-base font-semibold text-accent-foreground shadow-md transition hover:opacity-90 hover:shadow-lg"
          >
            <span className="material-symbols-outlined mr-2" style={{ fontSize: 20 }}>check_circle</span>
            {submitting ? "Saving…" : "Save shipment"}
          </Button>
        </section>
      </div>
    </AdminLayout>
  );
}
