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


type View = "desktop" | "phone";

function previewSrc(base: string, f: Form): string {
  const u = new URL(base);
  const put = (k: string, v: string) => { if (v.trim()) u.searchParams.set(k, v.trim()); };
  put("t", f.template); put("a", /^#[0-9a-fA-F]{6}$/.test(f.accent) ? f.accent : "");
  put("n", f.name); put("m", f.announcement); put("bt", f.bannerTitle); put("bx", f.bannerText);
  return u.toString();
}

function Preview({ base, form, reload }: { base: string | null | undefined; form: Form; reload: number }) {
  const [view, setView] = useState<View>("phone");
  const [src, setSrc] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(400);

  useEffect(() => {
    if (!base) return;
    const t = setTimeout(() => setSrc(previewSrc(base, form)), 500);
    return () => clearTimeout(t);
  }, [base, form, reload]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el); setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const frameW = view === "phone" ? 390 : 1100;
  const scale = Math.min(1, (view === "phone" ? Math.min(width - 24, 390) : width) / frameW);
  const height = view === "phone" ? 700 : 640;

  return (
    <div className="rounded-xl border bg-card p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="text-sm font-semibold">Live preview</div>
        <div className="inline-flex rounded-lg border p-0.5 text-xs">
          {(["phone", "desktop"] as View[]).map(v => (
            <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
              className={`rounded-md px-3 py-1.5 ${view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{v === "phone" ? "Phone" : "Computer"}</button>
          ))}
        </div>
      </div>
      <div ref={box} className="overflow-hidden rounded-lg bg-muted/50 p-0" style={{ height: height * scale + (view === "phone" ? 24 : 0) }}>
        {src ? (
          <div className={view === "phone" ? "mx-auto mt-3 overflow-hidden rounded-[22px] border-4 border-foreground/80 bg-white" : ""}
            style={{ width: frameW * scale + (view === "phone" ? 8 : 0), height: height * scale + (view === "phone" ? 0 : 0) }}>
            <iframe title="Store preview" src={src} sandbox="allow-same-origin allow-forms"
              style={{ width: frameW, height, border: 0, transform: `scale(${scale})`, transformOrigin: "0 0", background: "#fff" }} />
          </div>
        ) : (
          <div className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">Save your store once and a live preview appears here.</div>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Changes show here as you type. They go on your website when you save.</p>
    </div>
  );
}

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
  const [reload, setReload] = useState(0);
  const logoRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (store && !form) setForm(fromStore(store)); }, [store, form]);

  function update(next: Store) { qc.setQueryData(["store"], next); setReload(n => n + 1); }
  async function run<T>(work: () => Promise<T>, ok?: string): Promise<T | undefined> {
    setBusy(true);
    try { const r = await work(); if (ok) toast.success(ok); return r; }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  }

  if (!store || !form) return <AdminLayout title="Website"><div className="skeleton h-40 w-full rounded-xl" /></AdminLayout>;
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const picked = (store.templates ?? []).find(t => t.id === form.template);
  const locked = !!picked?.locked;
  async function save() {
    const body: Record<string, string | null> = {};
    FIELDS.forEach(k => {
      if (k === "slug" && store!.addressLocked) return;
      const v = form![k].trim();
      body[k] = k === "name" || k === "slug" || k === "template" ? v : v === "" ? null : v;
      if (k === "template" && locked) body[k] = store!.template;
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
      <div className="grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_430px]">
      <div className="min-w-0 max-w-2xl space-y-4">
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
          <div className="flex items-baseline justify-between gap-2"><Label>Choose a look</Label><span className="text-xs text-muted-foreground">Tap one to preview it</span></div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(store.templates ?? []).map(t => {
              const on = form.template === t.id;
              return (
                <button key={t.id} type="button" onClick={() => setForm({ ...form, template: t.id, accent: "" })} aria-pressed={on}
                  className={`rounded-xl border p-2 text-left transition ${on ? "border-primary ring-2 ring-primary" : "hover:border-foreground/40"}`}>
                  <img src={`/looks/${t.id}.webp`} alt="" width={1152} height={864} loading="lazy" className="aspect-[4/3] w-full rounded-lg border object-cover object-top" />
                  <span className="mt-2 flex items-center justify-between gap-1 px-1">
                    <span className="text-sm font-semibold">{t.name}</span>
                    {t.locked && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">Starter</span>}
                  </span>
                  <span className="block px-1 pb-1 text-[11px] text-muted-foreground">{TEMPLATE_HINT[t.id]}</span>
                </button>
              );
            })}
          </div>
          {locked && <p className="mt-3 rounded-lg bg-muted p-3 text-xs">This look comes with the Starter plan. You can preview it, but your website keeps its current look until you upgrade.</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Label className="shrink-0">Main colour</Label>
            <input type="color" value={form.accent || picked?.accent || store.accent} onChange={e => setForm({ ...form, accent: e.target.value })} className="h-10 w-14 rounded border" aria-label="Main colour" />
            {form.accent && <Button type="button" variant="ghost" size="sm" onClick={() => setForm({ ...form, accent: "" })}>Use the look's colour</Button>}
            <span className="w-full text-xs text-muted-foreground sm:w-auto">Dark colours work best, since text on it is white.</span>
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
      <div className="lg:sticky lg:top-4 lg:self-start">
        <Preview base={store.previewUrl} form={form} reload={reload} />
      </div>
      </div>
    </AdminLayout>
  );
}
