import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, type Store } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/website")({ component: WebsitePage });

const FIELDS = ["name", "slug", "template", "accent", "announcement", "bannerTitle", "bannerText", "phone", "address", "hours", "deliveryInfo", "returnsInfo"] as const;
type Form = Record<(typeof FIELDS)[number], string>;

const TEMPLATE_HINT: Record<string, string> = {
  MARKET: "Provisions, wholesale, general goods", FASHION: "Clothing, shoes, bags", COUNTER: "Food and small sellers",
  GADGETS: "Phones and gadgets", BEAUTY: "Beauty and skin care", HOME: "Home and furniture",
};

function fromStore(s: Store): Form {
  const f = {} as Form;
  FIELDS.forEach(k => { f[k] = ((s as unknown as Record<string, string | null>)[k] ?? "") as string; });
  return f;
}

function WebsitePage() {
  const qc = useQueryClient();
  const { data: store } = useQuery({ queryKey: ["store"], queryFn: api.getStore });
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (store && !form) setForm(fromStore(store)); }, [store, form]);

  function update(next: Store) { qc.setQueryData(["store"], next); }
  async function run<T>(work: () => Promise<T>, ok?: string): Promise<T | undefined> {
    setBusy(true);
    try { const r = await work(); if (ok) toast.success(ok); return r; }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  }

  if (!store || !form) return <AdminLayout title="Website"><div className="skeleton h-40 w-full rounded-xl" /></AdminLayout>;
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  async function save() {
    const body: Record<string, string | null> = {};
    FIELDS.forEach(k => {
      if (k === "slug" && store!.addressLocked) return;
      const v = form![k].trim();
      body[k] = k === "name" || k === "slug" || k === "template" ? v : v === "" ? null : v;
    });
    const saved = await run(() => api.saveStore(body), "Saved");
    if (saved) update(saved);
  }
  async function image(kind: "logo" | "banner", file?: File | null) {
    if (!file) return;
    const saved = await run(() => api.uploadStoreImage(kind, file), "Picture saved");
    if (saved) update(saved);
  }

  const live = store.url;
  return (
    <AdminLayout title="Website">
      <div className="max-w-2xl space-y-4">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold">{store.published ? "Your website is live" : "Your website is not published"}</div>
              <a href={store.published ? live : store.previewUrl ?? "#"} target="_blank" rel="noreferrer" className="break-all text-sm underline">
                {store.published ? live : "Open a private preview (works for 2 hours)"}
              </a>
            </div>
            {store.published
              ? <Button variant="outline" disabled={busy} onClick={async () => { const s = await run(api.unpublishStore, "Website taken offline"); if (s) update(s); }}>Take offline</Button>
              : <Button disabled={busy} className="bg-accent text-accent-foreground" onClick={async () => { await save(); const s = await run(api.publishStore, "Your website is live"); if (s) update(s); }}>Publish</Button>}
          </div>
          {!store.published && <p className="mt-2 text-xs text-muted-foreground">To publish you need at least one item on the website and a way to take orders (pay on delivery or online payment, set on Payments & delivery).</p>}
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm space-y-3">
          <div><Label>Store name</Label><Input value={form.name} onChange={set("name")} maxLength={120} /></div>
          <div>
            <Label>Web address</Label>
            <div className="flex items-center gap-1 text-sm"><span className="text-muted-foreground">…/s/</span>
              <Input value={form.slug} onChange={set("slug")} disabled={store.addressLocked} maxLength={50} /></div>
            <p className="mt-1 text-xs text-muted-foreground">{store.addressLocked ? "Fixed once published, so links you've shared keep working." : "Small letters, numbers and dashes. This can't change after you publish."}</p>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <Label>Design</Label>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(store.templates ?? []).map(t => (
              <button key={t.id} type="button" onClick={() => setForm({ ...form, template: t.id, accent: "" })}
                className={`rounded-lg border p-3 text-left ${form.template === t.id ? "border-primary bg-primary/10" : ""}`}>
                <span className="mb-2 block h-3 w-10 rounded-full" style={{ background: t.accent }} />
                <span className="block text-sm font-semibold">{t.name}</span>
                <span className="block text-[11px] text-muted-foreground">{TEMPLATE_HINT[t.id]}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Label className="shrink-0">Main colour</Label>
            <input type="color" value={form.accent || store.accent} onChange={e => setForm({ ...form, accent: e.target.value })} className="h-10 w-14 rounded border" aria-label="Main colour" />
            <span className="text-xs text-muted-foreground">Dark colours work best, since text on it is white.</span>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {([["logo", store.logo, logoRef, "Logo"], ["banner", store.banner, bannerRef, "Banner picture"]] as const).map(([kind, url, ref, label]) => (
              <div key={kind}>
                <Label>{label}</Label>
                <div className="mt-1 flex items-center gap-2">
                  {url ? <img src={url} alt="" className="h-14 w-14 rounded-lg border object-cover" /> : <div className="grid h-14 w-14 place-items-center rounded-lg border text-xs text-muted-foreground">None</div>}
                  <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.click()}>{url ? "Change" : "Upload"}</Button>
                  {url && <Button type="button" variant="ghost" size="sm" onClick={async () => { const s = await run(() => api.removeStoreImage(kind)); if (s) update(s); }}>Remove</Button>}
                  <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => { image(kind, e.target.files?.[0]); e.target.value = ""; }} />
                </div>
              </div>
            ))}
          </div>
          <div><Label>Announcement bar (optional)</Label><Input value={form.announcement} onChange={set("announcement")} maxLength={160} placeholder="Free delivery in Abuja this week" /></div>
          <div><Label>Banner headline</Label><Input value={form.bannerTitle} onChange={set("bannerTitle")} maxLength={120} /></div>
          <div><Label>Banner text</Label><Input value={form.bannerText} onChange={set("bannerText")} maxLength={240} /></div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Phone number shown to shoppers</Label><Input value={form.phone} onChange={set("phone")} maxLength={40} /></div>
            <div><Label>Opening hours</Label><Input value={form.hours} onChange={set("hours")} maxLength={160} placeholder="Mon to Sat, 9am to 6pm" /></div>
          </div>
          <div><Label>Shop address</Label><Input value={form.address} onChange={set("address")} maxLength={300} /></div>
          <div><Label>Delivery information</Label><Textarea value={form.deliveryInfo} onChange={set("deliveryInfo")} maxLength={3000} rows={3} /></div>
          <div><Label>Returns policy</Label><Textarea value={form.returnsInfo} onChange={set("returnsInfo")} maxLength={3000} rows={3} /></div>
        </div>

        <Button disabled={busy} onClick={save} className="h-12 w-full bg-accent text-accent-foreground">Save changes</Button>
      </div>
    </AdminLayout>
  );
}
