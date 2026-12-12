import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, getCurrentUser, type Product, isManager } from "@/services/api";
import { fromKobo, toKobo } from "@/lib/naira";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Package, Upload, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/products")({ component: ProductsPage });

const emptyForm = { name: "", unit: "pc", price: "", costPrice: "", wholesalePrice: "", expiresOn: "", category: "", description: "", image: "", lowStockThreshold: "100" };

function ProductsPage() {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: api.listProducts });
  const { data: type } = useQuery({ queryKey: ["businessType"], queryFn: api.getBusinessType });
  const preset = type?.preset ?? null;
  const user = getCurrentUser();
  const isOwner = isManager(user);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null); // null = adding, else editing this product's id
  const [form, setForm] = useState(emptyForm);
  const fileRef = useRef<HTMLInputElement>(null);

  function openAddDialog() {
    setEditingId(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEditDialog(p: Product) {
    setEditingId(p.id);
    setForm({
      name: p.name, unit: p.unit, price: fromKobo(p.price), category: p.category,
      costPrice: p.costPrice != null ? fromKobo(p.costPrice) : "", wholesalePrice: p.wholesalePrice != null ? fromKobo(p.wholesalePrice) : "", expiresOn: p.expiresOn ?? "",
      description: p.description, image: p.image, lowStockThreshold: String(p.lowStockThreshold),
    });
    setOpen(true);
  }

  async function save() {
    if (!form.name.trim() || !form.category.trim() || !form.price) { toast.error("Name, category and price are required"); return; }
    const price = toKobo(form.price);
    const cost = form.costPrice.trim() ? toKobo(form.costPrice) : null;
    const wholesale = form.wholesalePrice.trim() ? toKobo(form.wholesalePrice) : null;
    if (price == null || (form.costPrice.trim() && cost == null) || (form.wholesalePrice.trim() && wholesale == null)) { toast.error("Check the prices. Use numbers only, like 2500 or 2500.50"); return; }
    const payload = {
      name: form.name.trim(), unit: form.unit, price, costPrice: cost, wholesalePrice: wholesale, expiresOn: form.expiresOn || null,
      category: form.category.trim(), description: form.description.trim(),
      image: form.image,
      lowStockThreshold: Number(form.lowStockThreshold) || 100,
    };
    try {
      if (editingId) {
        await api.updateProduct(editingId, payload);
        toast.success("Item updated");
      } else {
        await api.addProduct(payload);
        toast.success("Item added");
      }
    } catch (e) { toast.error((e as Error).message); return; }
    setOpen(false);
    setForm(emptyForm);
    setEditingId(null);
    qc.invalidateQueries({ queryKey: ["products"] });
  }

  async function remove(p: Product) {
    if (!window.confirm(`Delete "${p.name}"? This can't be undone.`)) return;
    try {
      await api.deleteProduct(p.id);
      toast.success("Product deleted");
      qc.invalidateQueries({ queryKey: ["products"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <AdminLayout title="Products">
      {isOwner && type && !type.type && (
        <div className="mb-4 rounded-xl border bg-card p-4">
          <p className="text-sm font-semibold">What do you sell?</p>
          <p className="mt-0.5 text-xs text-muted-foreground">We will suggest units and categories for your kind of shop. You can still type anything.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {type.options.map(o => (
              <button key={o.key} onClick={async () => { try { await api.setBusinessType(o.key); qc.invalidateQueries({ queryKey: ["businessType"] }); } catch (e) { toast.error((e as Error).message); } }}
                className="min-h-10 rounded-full bg-surface-container px-4 text-sm font-semibold text-on-surface-variant hover:bg-primary hover:text-primary-foreground">{o.label}</button>
            ))}
          </div>
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Everything you keep in stock. To sell something on your website, add it under Website items.</p>
        {isOwner && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button onClick={openAddDialog}><Plus className="mr-1 h-4 w-4" /> Add product</Button></DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>{editingId ? "Edit product" : "New product"}</DialogTitle></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2"><Label>Name</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div><Label>Category</Label><Input list="cat-hints" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder={preset?.categories[0] ?? "Apparel"} />
                  <datalist id="cat-hints">{(preset?.categories ?? []).map(c => <option key={c} value={c} />)}</datalist></div>
                <div><Label>Unit</Label><Input list="unit-hints" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="pc / pair / kg" />
                  <datalist id="unit-hints">{(preset?.units ?? []).map(u => <option key={u} value={u} />)}</datalist></div>
                <div><Label>Selling price (₦)</Label><Input inputMode="decimal" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} /></div>
                <div><Label>Wholesale price (₦)</Label><Input inputMode="decimal" value={form.wholesalePrice} onChange={e => setForm({ ...form, wholesalePrice: e.target.value })} placeholder="Optional" />
                  <p className="mt-1 text-xs text-muted-foreground">Used when you switch an invoice to wholesale prices.</p></div>
                <div><Label>Cost price (₦)</Label><Input inputMode="decimal" value={form.costPrice} onChange={e => setForm({ ...form, costPrice: e.target.value })} placeholder="Optional" />
                  <p className="mt-1 text-xs text-muted-foreground">What you paid. Only owners and managers see it.</p></div>
                {(preset?.expiry || form.expiresOn) && (
                  <div><Label>Expiry date</Label><Input type="date" value={form.expiresOn} onChange={e => setForm({ ...form, expiresOn: e.target.value })} />
                    <p className="mt-1 text-xs text-muted-foreground">Of the stock you hold. Update it when you restock.</p></div>
                )}
                <div><Label>Low-stock threshold</Label><Input type="number" value={form.lowStockThreshold} onChange={e => setForm({ ...form, lowStockThreshold: e.target.value })} /></div>
                <div className="sm:col-span-2">
                  <Label>Product photo (optional)</Label>
                  <div className="mt-1 flex gap-2">
                    <Input value={form.image.startsWith("data:") ? "" : form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="Paste an image URL…" />
                    <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                      <Upload className="mr-1 h-4 w-4" /> Upload
                    </Button>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async e => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      if (!file.type.startsWith("image/")) { toast.error("Please choose an image file"); return; }
                      if (file.size > 4 * 1024 * 1024) { toast.error("Image must be under 4MB"); return; }
                      const dataUrl = await new Promise<string>((resolve, reject) => {
                        const r = new FileReader();
                        r.onload = () => resolve(String(r.result));
                        r.onerror = () => reject(r.error);
                        r.readAsDataURL(file);
                      });
                      setForm(f => ({ ...f, image: dataUrl }));
                      toast.success("Photo attached");
                    }}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">Paste a link, or upload straight from your phone or laptop.</p>
                  {form.image && (
                    <div className="mt-2 flex items-center gap-2">
                      <img src={form.image} alt="Preview" className="h-16 w-16 rounded-lg border object-cover" />
                      <Button type="button" variant="ghost" size="sm" onClick={() => setForm(f => ({ ...f, image: "" }))}>Remove</Button>
                    </div>
                  )}
                </div>
                <div className="sm:col-span-2"><Label>Description</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              </div>
              <DialogFooter><Button onClick={save}>{editingId ? "Save changes" : "Save product"}</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {products.map(p => (
          <div key={p.id} className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="aspect-[4/3] bg-muted">{p.image ? <img src={p.image} alt={p.name} className="h-full w-full object-cover" loading="lazy" /> : <div className="grid h-full w-full place-items-center text-3xl font-bold text-muted-foreground">{p.name.slice(0, 1)}</div>}</div>
            <div className="p-3">
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground"><Package className="h-3 w-3" /> {p.category}</div>
              <div className="mt-0.5 truncate font-semibold">{p.name}</div>
              <div className="mt-1 flex items-center justify-between text-sm">
                {isOwner ? <span className="font-bold">{formatMoney(p.price)}</span> : <span />}
                <span className="text-muted-foreground">per {p.unit}</span>
              </div>
              {isOwner && p.wholesalePrice != null && <div className="mt-0.5 text-xs text-muted-foreground">Wholesale {formatMoney(p.wholesalePrice)}</div>}
              {p.expiresOn && <ExpiryChip date={p.expiresOn} />}
              {isOwner && (
                <div className="mt-2 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => openEditDialog(p)}>
                    <Pencil className="mr-1 h-3 w-3" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1 text-destructive" onClick={() => remove(p)}>
                    <Trash2 className="mr-1 h-3 w-3" /> Delete
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}

function ExpiryChip({ date }: { date: string }) {
  const days = Math.round((new Date(date + "T00:00:00").getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
  const text = days < 0 ? `Expired ${-days} ${-days === 1 ? "day" : "days"} ago` : days === 0 ? "Expires today" : `Expires in ${days} ${days === 1 ? "day" : "days"}`;
  return <span className={`chip mt-2 ${days <= 30 ? "chip-primary" : "chip-neutral"}`}>{text}</span>;
}
