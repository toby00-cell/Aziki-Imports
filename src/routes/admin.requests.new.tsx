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
import { toast } from "sonner";

export const Route = createFileRoute("/admin/requests/new")({ component: NewRequestPage });

function NewRequestPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = getCurrentUser();

  const { data: allWarehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: api.listWarehouses });
  const warehouses = useMemo(
    () => user?.role === "STAFF" ? allWarehouses.filter(w => user.warehouseIds.includes(w.id)) : allWarehouses,
    [allWarehouses, user],
  );

  const [warehouseId, setWarehouseId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState<number | "">("");
  const [reason, setReason] = useState("");
  const [receipt, setReceipt] = useState<string>("");
  const [receiptName, setReceiptName] = useState<string>("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data: invRows = [] } = useQuery({
    queryKey: ["warehouseInv", warehouseId],
    queryFn: () => warehouseId ? api.warehouseInventory(warehouseId) : Promise.resolve([]),
    enabled: !!warehouseId,
  });

  useEffect(() => {
    if (!user) navigate({ to: "/login" });
  }, [user, navigate]);

  function handleFile(f: File | null) {
    if (!f) { setReceipt(""); setReceiptName(""); return; }
    if (!f.type.startsWith("image/")) { toast.error("Please upload an image"); return; }
    if (f.size > 5 * 1024 * 1024) { toast.error("Image must be under 5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { setReceipt(String(reader.result)); setReceiptName(f.name); };
    reader.readAsDataURL(f);
  }

  async function submit() {
    if (!user) return;
    if (!warehouseId || !productId || !quantity || !reason.trim()) { toast.error("Fill every field"); return; }
    if (!receipt) { toast.error("A receipt photo is required"); return; }
    setSubmitting(true);
    try {
      await api.submitWithdrawalRequest({
        warehouseId, productId, quantity: Number(quantity),
        reason: reason.trim(), receiptImage: receipt, requestedBy: user.id,
      });
      qc.invalidateQueries();
      setSubmitted(true);
    } catch (e) { toast.error((e as Error).message); }
    finally { setSubmitting(false); }
  }

  if (submitted) {
    return (
      <AdminLayout title="Withdrawal request">
        <div className="glass-card rounded-2xl p-8 text-center shadow-sm">
          <div className="success-pop mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15 text-success">
            <span className="material-symbols-outlined" style={{ fontSize: 36 }}>check_circle</span>
          </div>
          <h2 className="mt-4 text-xl font-semibold text-foreground">Pending owner approval</h2>
          <p className="mt-2 text-sm text-on-surface-variant">Your request has been sent. You'll be notified once it's approved or rejected.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => {
              setSubmitted(false); setWarehouseId(""); setProductId(""); setQuantity(""); setReason(""); setReceipt(""); setReceiptName("");
            }}>Submit another</Button>
            <Button onClick={() => navigate({ to: "/admin/requests" })}>View my requests</Button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Submit withdrawal request">
      <p className="mb-6 text-sm text-on-surface-variant">Request approval to take stock out of a warehouse. A receipt photo is required.</p>

      <div className="space-y-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
        {/* Section 1 */}
        <section>
          <div className="section-header">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>inventory_2</span>
            What are you withdrawing?
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="flex items-center gap-1.5"><span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>warehouse</span> Warehouse</Label>
              <Select value={warehouseId} onValueChange={v => { setWarehouseId(v); setProductId(""); }}>
                <SelectTrigger className="mt-1.5 h-11"><SelectValue placeholder="Choose warehouse" /></SelectTrigger>
                <SelectContent>{warehouses.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="flex items-center gap-1.5"><span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>category</span> Product</Label>
              <Select value={productId} onValueChange={setProductId} disabled={!warehouseId}>
                <SelectTrigger className="mt-1.5 h-11"><SelectValue placeholder={warehouseId ? "Choose product" : "Pick a warehouse first"} /></SelectTrigger>
                <SelectContent>
                  {invRows.map(r => <SelectItem key={r.product.id} value={r.product.id}>{r.product.name} ({r.quantity.toLocaleString()} on hand)</SelectItem>)}
                  {invRows.length === 0 && warehouseId && <div className="p-2 text-xs text-on-surface-variant">No stock in this warehouse.</div>}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="flex items-center gap-1.5"><span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>tag</span> Quantity</Label>
              <Input type="number" min={1} value={quantity} onChange={e => setQuantity(e.target.value === "" ? "" : Number(e.target.value))} className="mt-1.5 h-12 text-lg tabular" />
            </div>
            <div>
              <Label className="flex items-center gap-1.5"><span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>notes</span> Reason</Label>
              <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Who is receiving it, why, reference number…" className="mt-1.5" />
            </div>
          </div>
        </section>

        {/* Section 2 */}
        <section>
          <div className="section-header">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>photo_camera</span>
            Receipt photo <span className="text-destructive">*</span>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex h-24 min-w-[200px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-outline px-4 text-sm font-semibold text-foreground transition hover:border-accent hover:bg-accent/5">
              <span className="material-symbols-outlined text-accent" style={{ fontSize: 28 }}>add_a_photo</span>
              {receipt ? "Change photo" : "Upload photo"}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => handleFile(e.target.files?.[0] || null)} />
            </label>
            {receipt && (
              <div className="flex items-center gap-3">
                <img src={receipt} alt="Receipt preview" className="h-24 w-24 rounded-md object-cover ring-1 ring-outline-variant" />
                <span className="text-xs text-on-surface-variant">{receiptName}</span>
              </div>
            )}
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-end gap-3 border-t border-outline-variant pt-4">
          <Button variant="ghost" onClick={() => navigate({ to: "/admin/requests" })} className="h-12">Cancel</Button>
          <Button onClick={submit} disabled={submitting} className="h-12 bg-accent px-8 text-base font-semibold text-accent-foreground shadow-md transition hover:opacity-90 hover:shadow-lg">
            <span className="material-symbols-outlined mr-2" style={{ fontSize: 20 }}>send</span>
            {submitting ? "Sending…" : "Submit for approval"}
          </Button>
        </section>
      </div>
    </AdminLayout>
  );
}

