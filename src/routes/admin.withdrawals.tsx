import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, getCurrentUser } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ArrowUpFromLine, Wifi, WifiOff, CheckCircle2, AlertTriangle, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { enqueueWithdrawal } from "@/lib/offline-queue";

export const Route = createFileRoute("/admin/withdrawals")({ component: WithdrawalPage });

const THRESHOLD_KEY = "import_app_withdrawal_threshold";

function WithdrawalPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = getCurrentUser();
  useEffect(() => { if (user && user.role !== "OWNER_ADMIN") { toast.error("Owner only"); navigate({ to: "/admin" }); } }, [user, navigate]);

  const { data: warehouses = [], isLoading: whLoading, error: whError } = useQuery({ queryKey: ["warehouses"], queryFn: api.listWarehouses });
  const [warehouseId, setWarehouseId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState<number | "">("");
  const [reason, setReason] = useState("");
  const [confirmation, setConfirmation] = useState<{ before: number; after: number; product: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [threshold, setThreshold] = useState<number>(100);

  useEffect(() => {
    const raw = typeof window !== "undefined" ? localStorage.getItem(THRESHOLD_KEY) : null;
    if (raw) setThreshold(Number(raw) || 100);
  }, []);
  function saveThreshold(v: number) {
    setThreshold(v);
    localStorage.setItem(THRESHOLD_KEY, String(v));
  }

  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  const { data: invRows = [] } = useQuery({
    queryKey: ["warehouseInv", warehouseId],
    queryFn: () => warehouseId ? api.warehouseInventory(warehouseId) : Promise.resolve([]),
    enabled: !!warehouseId,
  });
  const availableProducts = useMemo(() => invRows.filter(r => r.quantity > 0), [invRows]);
  const { data: currentStock = 0 } = useQuery({
    queryKey: ["stock", warehouseId, productId],
    queryFn: () => api.currentStock(warehouseId, productId),
    enabled: !!warehouseId && !!productId,
  });

  const selectedProduct = availableProducts.find(a => a.product.id === productId)?.product;
  const warehouseName = warehouses.find(w => w.id === warehouseId)?.name || "";

  function attemptSubmit() {
    if (!warehouseId || !productId || !quantity || !reason.trim()) { toast.error("Fill every field"); return; }
    if (Number(quantity) <= 0) { toast.error("Quantity must be greater than zero"); return; }
    if (Number(quantity) > currentStock) { toast.error("Not enough stock in this warehouse"); return; }
    if (Number(quantity) >= threshold) { setConfirmOpen(true); return; }
    doSubmit();
  }

  async function doSubmit() {
    setConfirmOpen(false);
    if (!online) {
      // Real offline persistence: write to the local queue so this entry
      // survives a page close/refresh, instead of only updating the screen.
      enqueueWithdrawal({
        warehouseId, productId,
        productName: selectedProduct?.name || "",
        quantity: Number(quantity), reason: reason.trim(),
        userId: user!.id,
      });
      toast.success("Saved locally — will sync automatically when back online");
      setConfirmation({ before: currentStock, after: currentStock - Number(quantity), product: selectedProduct?.name || "" });
      setQuantity(""); setReason("");
      return;
    }
    try {
      const res = await api.recordWithdrawal(warehouseId, productId, Number(quantity), reason.trim(), user!.id);
      setConfirmation({ before: currentStock, after: res.newLevel, product: selectedProduct?.name || "" });
      setQuantity(""); setReason("");
      qc.invalidateQueries();
      toast.success("Stock taken out and recorded");
    } catch (e) { toast.error((e as Error).message); }
  }

  if (whError) return <AdminLayout title="Take out stock"><ErrorState message="Could not load warehouses." /></AdminLayout>;
  if (whLoading) return <AdminLayout title="Take out stock"><LoadingState /></AdminLayout>;

  return (
    <AdminLayout title="Take out stock">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <ArrowUpFromLine className="h-4 w-4" /> Every entry is permanent and appears in the audit trail.
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-full border bg-card px-2 py-1 text-[11px]">
            <Settings2 className="h-3 w-3 text-muted-foreground" />
            <span className="text-muted-foreground">Confirm above</span>
            <input
              type="number" min={1}
              value={threshold}
              onChange={e => saveThreshold(Math.max(1, Number(e.target.value) || 1))}
              className="w-16 rounded border bg-background px-1 py-0.5 text-xs"
            />
            <span className="text-muted-foreground">units</span>
          </div>
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${online ? "bg-success/15 text-success" : "bg-warn/20 text-warn-foreground"}`}>
            {online ? <><Wifi className="h-3 w-3" /> Online</> : <><WifiOff className="h-3 w-3" /> Offline — entries will sync later</>}
          </span>
        </div>
      </div>

      <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Warehouse</Label>
            <Select value={warehouseId} onValueChange={v => { setWarehouseId(v); setProductId(""); }}>
              <SelectTrigger><SelectValue placeholder="Choose warehouse" /></SelectTrigger>
              <SelectContent>{warehouses.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Product</Label>
            <Select value={productId} onValueChange={setProductId} disabled={!warehouseId}>
              <SelectTrigger><SelectValue placeholder={warehouseId ? "Choose product" : "Pick a warehouse first"} /></SelectTrigger>
              <SelectContent>
                {availableProducts.map(r => <SelectItem key={r.product.id} value={r.product.id}>{r.product.name} ({r.quantity.toLocaleString()} on hand)</SelectItem>)}
                {availableProducts.length === 0 && warehouseId && <div className="p-2 text-xs text-muted-foreground">No stock in this warehouse.</div>}
              </SelectContent>
            </Select>
          </div>
        </div>

        {productId && (
          <div className="rounded-lg bg-muted p-3 text-sm">
            Current stock in warehouse: <span className="font-bold">{currentStock.toLocaleString()}</span>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
          <div><Label>Quantity to take out</Label><Input type="number" min={1} value={quantity} onChange={e => setQuantity(e.target.value === "" ? "" : Number(e.target.value))} className="h-12 text-lg" /></div>
          <div><Label>Reason / note</Label><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Sold to Balogun Market, damaged in transit, etc." /></div>
        </div>

        <Button onClick={attemptSubmit} className="h-12 w-full text-base sm:w-auto sm:px-8">Confirm — Take out stock</Button>
      </div>

      {confirmation && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
          <div>
            <div className="font-semibold">{confirmation.product}: recorded</div>
            <div className="text-muted-foreground">Before: <b className="text-foreground">{confirmation.before.toLocaleString()}</b> → After: <b className="text-foreground">{confirmation.after.toLocaleString()}</b></div>
          </div>
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warn-foreground" />
              Large withdrawal — please confirm
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p>
                  You're about to remove <b>{Number(quantity).toLocaleString()}</b> units of{" "}
                  <b>{selectedProduct?.name}</b> from <b>{warehouseName}</b>.
                </p>
                <p className="text-muted-foreground">
                  This is at or above your alert threshold of {threshold.toLocaleString()} units.
                  This action can't be undone and will appear permanently in the audit trail.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doSubmit}>Yes, take out stock</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}

function LoadingState() {
  return <div className="grid place-items-center rounded-xl border bg-card p-16 text-sm text-muted-foreground">Loading…</div>;
}
function ErrorState({ message }: { message: string }) {
  return <div className="grid place-items-center rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-sm text-destructive">{message}</div>;
}
