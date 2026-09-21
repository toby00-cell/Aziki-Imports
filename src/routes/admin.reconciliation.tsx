import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, getCurrentUser, nameOf, formatDate } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ClipboardCheck, CheckCircle2, AlertTriangle, ScrollText } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/reconciliation")({ component: ReconciliationPage });

function ReconciliationPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = getCurrentUser();
  useEffect(() => { if (user && user.role !== "OWNER_ADMIN") { toast.error("Owner only"); navigate({ to: "/admin" }); } }, [user, navigate]);

  const { data: warehouses = [], isLoading: whLoading, error: whError } = useQuery({ queryKey: ["warehouses"], queryFn: api.listWarehouses });
  const { data: history = [], isLoading: hLoading } = useQuery({ queryKey: ["reconciliations"], queryFn: api.listReconciliations });

  const [warehouseId, setWarehouseId] = useState("");
  const [productId, setProductId] = useState("");
  const [counted, setCounted] = useState<number | "">("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<{ system: number; counted: number; variance: number; product: string } | null>(null);

  const { data: invRows = [] } = useQuery({
    queryKey: ["warehouseInv", warehouseId],
    queryFn: () => warehouseId ? api.warehouseInventory(warehouseId) : Promise.resolve([]),
    enabled: !!warehouseId,
  });
  const availableProducts = useMemo(() => invRows, [invRows]);
  const { data: systemQty = 0 } = useQuery({
    queryKey: ["stock", warehouseId, productId],
    queryFn: () => api.currentStock(warehouseId, productId),
    enabled: !!warehouseId && !!productId,
  });

  async function submit() {
    if (!warehouseId || !productId || counted === "") { toast.error("Fill every field"); return; }
    if (Number(counted) < 0) { toast.error("Count cannot be negative"); return; }
    try {
      const rec = await api.recordReconciliation(warehouseId, productId, Number(counted), note.trim(), user!.id);
      setResult({ system: rec.systemQty, counted: rec.countedQty, variance: rec.variance, product: nameOf.product(rec.productId) });
      setCounted(""); setNote("");
      qc.invalidateQueries();
      toast.success("Reconciliation saved");
    } catch (e) { toast.error((e as Error).message); }
  }

  if (whError) return <AdminLayout title="Reconciliation"><div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Could not load warehouses.</div></AdminLayout>;

  return (
    <AdminLayout title="Stock reconciliation">
      <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <ClipboardCheck className="h-4 w-4" /> Match the system's count against what's physically on your shelves.
      </div>

      {whLoading ? (
        <div className="grid place-items-center rounded-xl border bg-card p-12 text-sm text-muted-foreground">Loading…</div>
      ) : (
      <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Warehouse</Label>
            <Select value={warehouseId} onValueChange={v => { setWarehouseId(v); setProductId(""); setResult(null); }}>
              <SelectTrigger><SelectValue placeholder="Choose warehouse" /></SelectTrigger>
              <SelectContent>{warehouses.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Product</Label>
            <Select value={productId} onValueChange={v => { setProductId(v); setResult(null); }} disabled={!warehouseId}>
              <SelectTrigger><SelectValue placeholder={warehouseId ? "Choose product" : "Pick a warehouse first"} /></SelectTrigger>
              <SelectContent>
                {availableProducts.map(r => <SelectItem key={r.product.id} value={r.product.id}>{r.product.name}</SelectItem>)}
                {availableProducts.length === 0 && warehouseId && <div className="p-2 text-xs text-muted-foreground">No stock tracked here yet.</div>}
              </SelectContent>
            </Select>
          </div>
        </div>

        {productId && (
          <div className="rounded-lg bg-muted p-3 text-sm">
            System says: <span className="font-bold">{systemQty.toLocaleString()}</span> units on hand
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
          <div>
            <Label>Physical count</Label>
            <Input type="number" min={0} value={counted} onChange={e => setCounted(e.target.value === "" ? "" : Number(e.target.value))} className="h-12 text-lg" />
          </div>
          <div>
            <Label>Note (optional)</Label>
            <Textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Anything relevant — recount plan, suspected cause, etc." />
          </div>
        </div>

        <Button onClick={submit} className="h-12 w-full text-base sm:w-auto sm:px-8">Save reconciliation</Button>
      </div>
      )}

      {result && (
        result.variance === 0 ? (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
            <div>
              <div className="font-semibold">{result.product}: matches</div>
              <div className="text-muted-foreground">System and physical count both show <b className="text-foreground">{result.system.toLocaleString()}</b> units.</div>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
            <div>
              <div className="font-semibold">{result.product}: variance detected</div>
              <div className="text-muted-foreground">
                System said <b className="text-foreground">{result.system.toLocaleString()}</b>, you counted{" "}
                <b className="text-foreground">{result.counted.toLocaleString()}</b> —{" "}
                <b className="text-foreground">{Math.abs(result.variance).toLocaleString()} units {result.variance < 0 ? "unaccounted for" : "over"}</b>.
                Stock levels have been adjusted and the change is logged in the audit trail.
              </div>
            </div>
          </div>
        )
      )}

      <h2 className="mt-8 mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        <ScrollText className="h-4 w-4" /> Past reconciliations
      </h2>
      <div className="overflow-hidden rounded-xl border bg-card">
        {hLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Loading history…</div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No reconciliations yet — record your first count above.</div>
        ) : (
          <ul className="divide-y">
            {history.map(r => (
              <li key={r.id} className="grid gap-1 p-3 text-sm sm:grid-cols-[140px_1fr_1fr_120px_1fr] sm:items-center sm:gap-3">
                <div className="text-xs text-muted-foreground">{formatDate(r.date)}</div>
                <div className="font-medium">{nameOf.warehouse(r.warehouseId)}</div>
                <div>{nameOf.product(r.productId)}</div>
                <div>
                  {r.variance === 0 ? (
                    <Badge className="bg-success text-success-foreground hover:bg-success">Matches</Badge>
                  ) : (
                    <Badge variant="destructive">{r.variance > 0 ? "+" : ""}{r.variance.toLocaleString()}</Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  Sys {r.systemQty.toLocaleString()} · Counted {r.countedQty.toLocaleString()}
                  {r.note && <div className="mt-0.5 italic">"{r.note}"</div>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AdminLayout>
  );
}
