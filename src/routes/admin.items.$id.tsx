import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, type Item } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ArrowDown, ArrowLeft, ArrowUp, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/items/$id")({ component: ItemPage });

const CONDITIONS = [["", "Not shown"], ["NEW", "New"], ["UK_USED", "UK used"], ["USED", "Used"], ["REFURBISHED", "Refurbished"]] as const;

function ItemPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: item } = useQuery({ queryKey: ["item", id], queryFn: () => api.getItem(id) });
  const [f, setF] = useState<Record<string, string> | null>(null);
  const [visible, setVisible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [newV, setNewV] = useState({ colour: "", size: "", price: "" });
  const [photoColour, setPhotoColour] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (item && !f) {
      setF({ name: item.name, category: item.category, description: item.description, details: item.details, condition: item.condition ?? "",
        warranty: item.warranty ?? "", fulfilment: item.fulfilment, leadDays: item.leadDays ? String(item.leadDays) : "" });
      setVisible(item.visible);
    }
  }, [item, f]);

  const take = (next: Item) => { qc.setQueryData(["item", id], next); qc.invalidateQueries({ queryKey: ["items"] }); };
  async function run(work: () => Promise<Item>, ok?: string) {
    setBusy(true);
    try { take(await work()); if (ok) toast.success(ok); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  }

  if (!item || !f) return <AdminLayout title="Item"><div className="skeleton h-40 w-full rounded-xl" /></AdminLayout>;
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const colours = [...new Set(item.variants.map(v => v.colour).filter(Boolean))] as string[];

  const save = () => run(() => api.updateItem(id, {
    name: f.name.trim(), category: f.category.trim(), description: f.description, details: f.details,
    condition: (f.condition || null) as Item["condition"], warranty: f.warranty.trim() || null,
    fulfilment: f.fulfilment as Item["fulfilment"], leadDays: f.fulfilment === "MADE_TO_ORDER" && f.leadDays ? Number(f.leadDays) : null, visible,
  }), "Saved");

  async function remove() {
    if (!window.confirm("Remove this item from your website? Your stock and its history stay.")) return;
    try { await api.deleteItem(id); qc.invalidateQueries({ queryKey: ["items"] }); qc.invalidateQueries({ queryKey: ["products"] }); navigate({ to: "/admin/items" }); }
    catch (e) { toast.error((e as Error).message); }
  }
  function move(i: number, d: number) {
    const ids = item!.photos.map(p => p.id); const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => api.orderPhotos(id, ids));
  }

  return (
    <AdminLayout title={item.name}>
      <Link to="/admin/items" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"><ArrowLeft className="h-4 w-4" /> All items</Link>
      <div className="max-w-2xl space-y-4">
        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Name</Label><Input value={f.name} onChange={set("name")} maxLength={150} /></div>
            <div><Label>Category</Label><Input value={f.category} onChange={set("category")} maxLength={100} /></div>
          </div>
          <div><Label>Description</Label><Textarea value={f.description} onChange={set("description")} rows={3} maxLength={5000} /></div>
          <div><Label>Extra details (size guide, measurements)</Label><Textarea value={f.details} onChange={set("details")} rows={3} maxLength={5000} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Condition</Label>
              <select value={f.condition} onChange={set("condition")} className="mt-1 h-10 w-full rounded-md border bg-background px-2 text-sm">
                {CONDITIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
            <div><Label>Warranty</Label><Input value={f.warranty} onChange={set("warranty")} placeholder="6 months" maxLength={120} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>How it is sold</Label>
              <select value={f.fulfilment} onChange={set("fulfilment")} className="mt-1 h-10 w-full rounded-md border bg-background px-2 text-sm">
                <option value="IN_STOCK">From stock I have</option><option value="MADE_TO_ORDER">Made to order</option></select></div>
            {f.fulfilment === "MADE_TO_ORDER" && <div><Label>Days to make</Label><Input type="number" min={1} max={365} value={f.leadDays} onChange={set("leadDays")} /></div>}
          </div>
          <label className="flex items-center justify-between gap-3 text-sm"><span>Show on my website</span><Switch checked={visible} onCheckedChange={setVisible} /></label>
          <Button disabled={busy} onClick={save} className="h-11 w-full bg-accent text-accent-foreground">Save changes</Button>
        </section>

        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">Versions and prices</h2>
          {item.variants.map(v => (
            <VariantRow key={v.id} v={v} busy={busy}
              onSave={(price, colour, size) => run(() => api.updateVariant(id, v.id, { price, colour: colour || null, size: size || null }), "Saved")}
              onRemove={() => { if (window.confirm("Take this version off the item? Its stock stays.")) run(() => api.removeVariant(id, v.id)); }} />
          ))}
          <div className="grid grid-cols-3 gap-2">
            <Input value={newV.colour} onChange={e => setNewV({ ...newV, colour: e.target.value })} placeholder="Colour" maxLength={40} />
            <Input value={newV.size} onChange={e => setNewV({ ...newV, size: e.target.value })} placeholder="Size" maxLength={40} />
            <Input type="number" min={0} value={newV.price} onChange={e => setNewV({ ...newV, price: e.target.value })} placeholder="Price ₦" />
          </div>
          <Button disabled={busy || !newV.price} variant="outline" className="w-full"
            onClick={() => run(async () => { const r = await api.addVariant(id, { colour: newV.colour.trim() || null, size: newV.size.trim() || null, price: Math.round(Number(newV.price) * 100) }); setNewV({ colour: "", size: "", price: "" }); return r; }, "Version added")}>Add a version</Button>
          <p className="text-xs text-muted-foreground">Stock quantities are added under Record Import, and the website updates by itself as you sell.</p>
        </section>

        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">Photos</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {item.photos.map((p, i) => (
              <div key={p.id} className="space-y-1">
                <img src={p.url} alt="" className="aspect-square w-full rounded-lg border object-cover" />
                <div className="truncate text-center text-[11px] text-muted-foreground">{p.colour ?? "All colours"}</div>
                <div className="flex justify-center gap-1">
                  <Button type="button" variant="ghost" size="icon" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="Move earlier"><ArrowUp className="h-4 w-4" /></Button>
                  <Button type="button" variant="ghost" size="icon" disabled={busy || i === item.photos.length - 1} onClick={() => move(i, 1)} aria-label="Move later"><ArrowDown className="h-4 w-4" /></Button>
                  <Button type="button" variant="ghost" size="icon" disabled={busy} onClick={() => run(() => api.removePhoto(id, p.id))} aria-label="Delete photo"><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
          </div>
          {colours.length > 0 && (
            <select value={photoColour} onChange={e => setPhotoColour(e.target.value)} className="h-10 w-full rounded-md border bg-background px-2 text-sm">
              <option value="">Photo shows all colours</option>{colours.map(c => <option key={c} value={c}>Photo of {c} only</option>)}
            </select>
          )}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
            onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) run(() => api.addPhoto(id, file, photoColour || undefined), "Photo added"); }} />
          <Button disabled={busy || item.photos.length >= 8} variant="outline" className="w-full" onClick={() => fileRef.current?.click()}>Add a photo (up to 8)</Button>
          <p className="text-xs text-muted-foreground">The first photo is the cover. Photos are resized for you.</p>
        </section>

        <Button variant="ghost" className="text-destructive" onClick={remove}>Remove from website</Button>
      </div>
    </AdminLayout>
  );
}

function VariantRow({ v, busy, onSave, onRemove }: { v: Item["variants"][number]; busy: boolean; onSave: (price: number, colour: string, size: string) => void; onRemove: () => void }) {
  const [price, setPrice] = useState(String(v.price / 100));
  const [colour, setColour] = useState(v.colour ?? "");
  const [size, setSize] = useState(v.size ?? "");
  const changed = Math.round(Number(price) * 100) !== v.price || colour !== (v.colour ?? "") || size !== (v.size ?? "");
  return (
    <div className="rounded-lg border p-3">
      <div className="grid grid-cols-3 gap-2">
        <Input value={colour} onChange={e => setColour(e.target.value)} placeholder="Colour" maxLength={40} aria-label="Colour" />
        <Input value={size} onChange={e => setSize(e.target.value)} placeholder="Size" maxLength={40} aria-label="Size" />
        <Input type="number" min={0} value={price} onChange={e => setPrice(e.target.value)} aria-label="Price in naira" />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{v.stock} in stock · now {formatMoney(v.price)}</span>
        <span className="flex gap-1">
          {changed && <Button size="sm" disabled={busy} onClick={() => onSave(Math.round(Number(price) * 100), colour.trim(), size.trim())}>Save</Button>}
          <Button size="sm" variant="ghost" disabled={busy} onClick={onRemove}>Remove</Button>
        </span>
      </div>
    </div>
  );
}
