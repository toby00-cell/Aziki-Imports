import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, type Product } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/items/")({ component: ItemsPage });

type Line = { productId: string; colour: string; size: string; price: string };
const blank = (): Line => ({ productId: "", colour: "", size: "", price: "" });

function ItemsPage() {
  const navigate = useNavigate();
  const { data: items = [], isLoading } = useQuery({ queryKey: ["items"], queryFn: api.listItems });
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: api.listProducts });
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [lines, setLines] = useState<Line[]>([blank()]);
  const [busy, setBusy] = useState(false);

  const free: Product[] = products.filter(p => !p.listingId);
  const setLine = (i: number, c: Partial<Line>) => setLines(lines.map((l, k) => k === i ? { ...l, ...c } : l));
  function pick(i: number, id: string) {
    const p = products.find(x => x.id === id);
    setLine(i, { productId: id, price: p ? String(p.price / 100) : lines[i].price, colour: p?.colour ?? "", size: p?.size ?? "" });
  }

  async function create() {
    if (!name.trim() || !category.trim()) { toast.error("Give the item a name and a category"); return; }
    const variants = lines.map(l => l.productId
      ? { productId: l.productId, colour: l.colour.trim() || null, size: l.size.trim() || null, ...(l.price ? { price: Math.round(Number(l.price) * 100) } : {}) }
      : { colour: l.colour.trim() || null, size: l.size.trim() || null, price: Math.round(Number(l.price) * 100) });
    if (variants.some(v => v.price !== undefined && !(v.price >= 0))) { toast.error("Every variant needs a price"); return; }
    setBusy(true);
    try {
      const item = await api.createItem({ name: name.trim(), category: category.trim(), variants } as never);
      toast.success("Item added. Now add photos.");
      navigate({ to: "/admin/items/$id", params: { id: item.id } });
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <AdminLayout title="Website items">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-md text-sm text-muted-foreground">What shoppers see on your website. Each item can have colours and sizes, and each one is tracked in your stock.</p>
        <Button onClick={() => setAdding(!adding)}><Plus className="mr-1 h-4 w-4" /> New item</Button>
      </div>

      {adding && (
        <div className="mb-4 max-w-2xl space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Item name</Label><Input value={name} onChange={e => setName(e.target.value)} placeholder="Straight leg jeans" maxLength={150} /></div>
            <div><Label>Category</Label><Input value={category} onChange={e => setCategory(e.target.value)} placeholder="Jeans" maxLength={100} /></div>
          </div>
          <Label>Versions of this item</Label>
          {lines.map((l, i) => (
            <div key={i} className="space-y-2 rounded-lg border p-3">
              {free.length > 0 && (
                <select value={l.productId} onChange={e => pick(i, e.target.value)} className="h-10 w-full rounded-md border bg-background px-2 text-sm">
                  <option value="">New version (not in stock yet)</option>
                  {free.map(p => <option key={p.id} value={p.id}>Use stock item: {p.name}</option>)}
                </select>
              )}
              <div className="grid grid-cols-3 gap-2">
                <Input value={l.colour} onChange={e => setLine(i, { colour: e.target.value })} placeholder="Colour" maxLength={40} />
                <Input value={l.size} onChange={e => setLine(i, { size: e.target.value })} placeholder="Size" maxLength={40} />
                <Input type="number" min={0} value={l.price} onChange={e => setLine(i, { price: e.target.value })} placeholder="Price ₦" />
              </div>
              {lines.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => setLines(lines.filter((_, k) => k !== i))}><Trash2 className="mr-1 h-3 w-3" /> Remove</Button>}
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setLines([...lines, blank()])}><Plus className="mr-1 h-4 w-4" /> Another colour or size</Button>
          <p className="text-xs text-muted-foreground">Leave colour and size empty if the item has only one version. Add the quantity you have under Record Import.</p>
          <Button disabled={busy} onClick={create} className="h-11 w-full bg-accent text-accent-foreground">Create item</Button>
        </div>
      )}

      {isLoading ? <div className="skeleton h-24 w-full rounded-xl" /> : items.length === 0 ? (
        <div className="grid place-items-center gap-2 rounded-xl border bg-card p-12 text-center shadow-sm">
          <p className="text-base font-semibold">No items on your website yet</p>
          <p className="max-w-xs text-sm text-on-surface-variant">Add your first item, then publish your website.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(it => {
            const units = it.variants.reduce((n, v) => n + v.stock, 0);
            const prices = it.variants.map(v => v.price);
            return (
              <Link key={it.id} to="/admin/items/$id" params={{ id: it.id }} className="overflow-hidden rounded-xl border bg-card shadow-sm transition hover:shadow-md">
                <div className="aspect-[4/3] bg-muted">
                  {it.photos[0] ? <img src={it.photos[0].url} alt="" className="h-full w-full object-cover" loading="lazy" /> : <div className="grid h-full place-items-center text-3xl font-bold text-muted-foreground">{it.name.slice(0, 1)}</div>}
                </div>
                <div className="p-3">
                  <div className="truncate font-semibold">{it.name}</div>
                  <div className="text-sm">{prices.length ? `${prices.length > 1 && Math.min(...prices) !== Math.max(...prices) ? "From " : ""}${formatMoney(Math.min(...prices))}` : ""}</div>
                  <div className="mt-1 flex flex-wrap gap-1 text-xs">
                    <span className="chip chip-neutral">{it.variants.length} {it.variants.length === 1 ? "version" : "versions"}</span>
                    <span className={`chip ${units === 0 && it.fulfilment === "IN_STOCK" ? "chip-warn" : "chip-success"}`}>{it.fulfilment === "MADE_TO_ORDER" ? "Made to order" : `${units} in stock`}</span>
                    {!it.visible && <span className="chip chip-neutral">Hidden</span>}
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
