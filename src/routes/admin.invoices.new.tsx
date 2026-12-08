import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2 } from "lucide-react";
import { fromKobo, toKobo } from "@/lib/naira";
import { showError } from "@/lib/errors";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/invoices/new")({
  validateSearch: (s: Record<string, unknown>) => ({
    mode: s.mode === "sale" ? ("sale" as const) : ("invoice" as const),
    edit: typeof s.edit === "string" ? s.edit : undefined,
  }),
  component: NewInvoice,
});

type Line = { productId: string; description: string; quantity: string; price: string };
const blank = (): Line => ({ productId: "", description: "", quantity: "1", price: "" });

function NewInvoice() {
  const { mode, edit } = Route.useSearch();
  const sale = mode === "sale";
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: api.listProducts });
  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: api.listWarehouses });
  const { data: customers = [] } = useQuery({ queryKey: ["customers"], queryFn: () => api.listCustomers() });
  const { data: settings } = useQuery({ queryKey: ["invoice-settings"], queryFn: api.getInvoiceSettings });
  const { data: existing } = useQuery({ queryKey: ["invoice", edit], queryFn: () => api.getInvoice(edit!), enabled: !!edit });

  const [customerId, setCustomerId] = useState("");
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [email, setEmail] = useState(""); const [address, setAddress] = useState("");
  const [lines, setLines] = useState<Line[]>([blank()]);
  const [wholesale, setWholesale] = useState(false);
  const [discount, setDiscount] = useState("");
  const [vat, setVat] = useState(false);
  const [due, setDue] = useState("");
  const [note, setNote] = useState("");
  const [stockOut, setStockOut] = useState(sale);
  const [warehouseId, setWarehouseId] = useState("");
  const [method, setMethod] = useState("CASH");
  const [busy, setBusy] = useState(false);
  const [filled, setFilled] = useState(false);

  useEffect(() => { if (!warehouseId && warehouses[0]) setWarehouseId(warehouses[0].id); }, [warehouses, warehouseId]);
  useEffect(() => { if (settings && !edit) setVat(settings.vatDefault); }, [settings, edit]);
  useEffect(() => {
    if (!existing || filled) return;
    setCustomerId(existing.customerId ?? ""); setName(existing.customerName); setPhone(existing.customerPhone ?? ""); setEmail(existing.customerEmail ?? "");
    setAddress(existing.customerAddress ?? ""); setDiscount(existing.discount ? fromKobo(existing.discount) : ""); setVat(existing.vatRateBp > 0);
    setDue(existing.dueDate ?? ""); setNote(existing.note ?? ""); setStockOut(existing.stockOut); if (existing.warehouseId) setWarehouseId(existing.warehouseId);
    setLines((existing.items ?? []).map(i => ({ productId: i.productId ?? "", description: i.description, quantity: String(i.quantity), price: fromKobo(i.unitPrice) })));
    setFilled(true);
  }, [existing, filled]);

  const pickCustomer = (id: string) => {
    setCustomerId(id);
    const c = customers.find(x => x.id === id);
    if (c) { setName(c.name); setPhone(c.phone ?? ""); setEmail(c.email ?? ""); setAddress(c.address ?? ""); }
  };
  const priceOf = (productId: string) => {
    const p = products.find(x => x.id === productId);
    return p ? (wholesale && p.wholesalePrice != null ? p.wholesalePrice : p.price) : null;
  };
  const setLine = (i: number, change: Partial<Line>) => setLines(ls => ls.map((l, k) => (k === i ? { ...l, ...change } : l)));
  const pickProduct = (i: number, productId: string) => {
    const p = products.find(x => x.id === productId);
    const price = priceOf(productId);
    setLine(i, { productId, description: p?.name ?? "", price: price == null ? "" : fromKobo(price) });
  };
  // Switching between retail and wholesale re-prices the lines that came from a product.
  const toggleWholesale = (on: boolean) => {
    setWholesale(on);
    setLines(ls => ls.map(l => {
      const p = products.find(x => x.id === l.productId);
      return p ? { ...l, price: fromKobo(on && p.wholesalePrice != null ? p.wholesalePrice : p.price) } : l;
    }));
  };

  const parsed = useMemo(() => lines.map(l => ({ ...l, qty: Number(l.quantity), kobo: toKobo(l.price) })), [lines]);
  const subtotal = parsed.reduce((n, l) => n + (Number.isInteger(l.qty) && l.kobo != null ? l.qty * l.kobo : 0), 0);
  const disc = discount.trim() ? toKobo(discount) : 0;
  const rate = vat ? (settings?.vatRateBp ?? 750) : 0;
  const taxable = Math.max(0, subtotal - (disc ?? 0));
  const tax = Math.floor((taxable * rate + 5000) / 10000);
  const total = taxable + tax;

  function payload(send: boolean) {
    if (parsed.some(l => !l.description.trim() && !l.productId)) { toast.error("Every line needs an item"); return null; }
    if (parsed.some(l => !Number.isInteger(l.qty) || l.qty < 1 || l.kobo == null)) { toast.error("Check the quantities and prices"); return null; }
    if (disc == null) { toast.error("Check the discount"); return null; }
    if (!sale && !name.trim() && !customerId) { toast.error("Who is this invoice for?"); return null; }
    return {
      customerId: customerId || null, customerName: name.trim() || undefined, customerPhone: phone.trim() || undefined,
      customerEmail: email.trim() || undefined, customerAddress: address.trim() || undefined,
      dueDate: !sale && due ? due : null, note: note.trim() || undefined, discount: disc, vat, stockOut,
      warehouseId: stockOut ? warehouseId : null,
      lines: parsed.map(l => ({ productId: l.productId || null, description: l.description.trim() || undefined, quantity: l.qty, unitPrice: l.kobo! })),
      send, ...(sale && send ? { payment: { method } } : {}),
    };
  }

  async function save(send: boolean) {
    const data = payload(send);
    if (!data) return;
    setBusy(true);
    try {
      let inv;
      if (edit) { inv = await api.updateInvoice(edit, data); if (send) inv = await api.sendInvoice(edit); }
      else inv = await api.createInvoice(data);
      qc.invalidateQueries({ queryKey: ["invoices"] }); qc.invalidateQueries({ queryKey: ["products"] }); qc.invalidateQueries({ queryKey: ["customers"] });
      toast.success(sale ? "Sale recorded" : send ? `Invoice ${inv.number} sent` : "Draft saved");
      nav({ to: "/admin/invoices/$id", params: { id: inv.id } });
    } catch (e) { showError(e); }
    finally { setBusy(false); }
  }

  return (
    <AdminLayout title={edit ? "Edit draft" : sale ? "New sale" : "New invoice"}>
      <div className="max-w-2xl space-y-4">
        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">{sale ? "Customer (optional)" : "Customer"}</h2>
          {customers.length > 0 && (
            <select className="h-11 w-full rounded-md border bg-background px-3 text-sm" value={customerId} onChange={e => pickCustomer(e.target.value)}>
              <option value="">{sale ? "Walk-in customer" : "Choose a saved customer, or type below"}</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ""}</option>)}
            </select>
          )}
          {!customerId && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input className="h-11" placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
              <Input className="h-11" placeholder="Phone" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} />
              <Input className="h-11" placeholder="Email (for the pay link)" type="email" value={email} onChange={e => setEmail(e.target.value)} />
              <Input className="h-11" placeholder="Address" value={address} onChange={e => setAddress(e.target.value)} />
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Items</h2>
            <label className="flex items-center gap-2 text-sm"><span>Wholesale prices</span><Switch checked={wholesale} onCheckedChange={toggleWholesale} /></label>
          </div>
          {parsed.map((l, i) => (
            <div key={i} className="space-y-2 rounded-lg border p-3">
              <select className="h-11 w-full rounded-md border bg-background px-3 text-sm" value={l.productId} onChange={e => pickProduct(i, e.target.value)}>
                <option value="">Other item (type it)</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <Input className="h-11" placeholder="Description" value={l.description} onChange={e => setLine(i, { description: e.target.value })} />
              <div className="grid grid-cols-[1fr_2fr_auto] items-end gap-2">
                <div><Label className="text-xs">Qty</Label><Input className="h-11" inputMode="numeric" value={l.quantity} onChange={e => setLine(i, { quantity: e.target.value })} /></div>
                <div><Label className="text-xs">Price (₦)</Label><Input className="h-11" inputMode="decimal" value={l.price} onChange={e => setLine(i, { price: e.target.value })} /></div>
                <Button type="button" variant="ghost" className="h-11" aria-label="Remove line" disabled={lines.length === 1} onClick={() => setLines(ls => ls.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" className="h-11" onClick={() => setLines(ls => [...ls, blank()])}><Plus className="mr-1 h-4 w-4" /> Add item</Button>
        </section>

        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <div className="grid gap-2 sm:grid-cols-2">
            <div><Label className="text-xs">Discount (₦)</Label><Input className="h-11" inputMode="decimal" value={discount} onChange={e => setDiscount(e.target.value)} /></div>
            {!sale && <div><Label className="text-xs">Due date</Label><Input className="h-11" type="date" value={due} onChange={e => setDue(e.target.value)} /></div>}
          </div>
          <label className="flex items-center justify-between gap-3 text-sm"><span>Add VAT ({(settings?.vatRateBp ?? 750) / 100}%)</span><Switch checked={vat} onCheckedChange={setVat} /></label>
          <label className="flex items-center justify-between gap-3 text-sm"><span>Take these items out of stock</span><Switch checked={stockOut} onCheckedChange={setStockOut} /></label>
          {stockOut && (
            <select className="h-11 w-full rounded-md border bg-background px-3 text-sm" value={warehouseId} onChange={e => setWarehouseId(e.target.value)}>
              {warehouses.map(w => <option key={w.id} value={w.id}>From {w.name}</option>)}
            </select>
          )}
          <Input className="h-11" placeholder="Note shown on the invoice (optional)" value={note} onChange={e => setNote(e.target.value)} />
          <div className="space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(subtotal)}</span></div>
            {!!disc && <div className="flex justify-between"><span>Discount</span><span>-{formatMoney(disc)}</span></div>}
            {rate > 0 && <div className="flex justify-between"><span>VAT</span><span>{formatMoney(tax)}</span></div>}
            <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{formatMoney(total)}</span></div>
          </div>
        </section>

        {sale ? (
          <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
            <Label className="text-sm">Paid with</Label>
            <select className="h-11 w-full rounded-md border bg-background px-3 text-sm" value={method} onChange={e => setMethod(e.target.value)}>
              <option value="CASH">Cash</option><option value="TRANSFER">Bank transfer</option><option value="POS">POS</option><option value="OTHER">Other</option>
            </select>
            <Button className="h-12 w-full" disabled={busy} onClick={() => save(true)}>{busy ? "Saving…" : `Record sale ${formatMoney(total)}`}</Button>
          </section>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="outline" className="h-12" disabled={busy} onClick={() => save(false)}>Save draft</Button>
            <Button className="h-12" disabled={busy} onClick={() => save(true)}>{busy ? "Sending…" : "Send invoice"}</Button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
