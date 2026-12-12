import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, getCurrentUser, type Store } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/payments")({ component: PaymentsPage });

type Row = { name: string; fee: string };

function PaymentsPage() {
  const qc = useQueryClient();
  const isOwner = getCurrentUser()?.role === "OWNER_ADMIN";
  const { data: store } = useQuery({ queryKey: ["store"], queryFn: api.getStore });
  const [pickup, setPickup] = useState(true);
  const [cod, setCod] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [wa, setWa] = useState("");
  const [waOn, setWaOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!store || ready) return;
    setPickup(store.pickupEnabled); setCod(store.payOnDelivery); setWa(store.whatsapp ?? ""); setWaOn(store.whatsappEnabled);
    setRows(store.deliveryAreas.map(a => ({ name: a.name, fee: String(a.fee / 100) })));
    setReady(true);
  }, [store, ready]);

  if (!store) return <AdminLayout title="Payments & delivery"><div className="skeleton h-40 w-full rounded-xl" /></AdminLayout>;
  const put = (s: Store) => qc.setQueryData(["store"], s);
  async function run(work: () => Promise<Store>, ok: string) {
    setBusy(true);
    try {
      // The store must exist before settings can be saved to it.
      if (!store!.saved && store!.saved !== undefined) put(await api.saveStore({}));
      put(await work()); toast.success(ok);
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  }

  const saveDelivery = () => {
    const areas = rows.filter(r => r.name.trim()).map(r => ({ name: r.name.trim(), fee: Math.round(Number(r.fee || 0) * 100) }));
    if (areas.some(a => !Number.isFinite(a.fee) || a.fee < 0)) { toast.error("Check the delivery prices"); return; }
    run(() => api.saveDelivery({ pickupEnabled: pickup, payOnDelivery: cod, areas }), "Saved");
  };

  return (
    <AdminLayout title="Payments & delivery">
      <div className="max-w-2xl space-y-4">
        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">How shoppers get their order</h2>
          <label className="flex items-center justify-between gap-3 text-sm"><span>Pick-up from your shop (free)</span><Switch checked={pickup} onCheckedChange={setPickup} /></label>
          <div>
            <Label>Delivery areas and prices</Label>
            <div className="mt-2 space-y-2">
              {rows.map((r, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input value={r.name} onChange={e => setRows(rows.map((x, k) => k === i ? { ...x, name: e.target.value } : x))} placeholder="Wuse and Garki" maxLength={80} />
                  <div className="flex items-center gap-1"><span className="text-sm">₦</span>
                    <Input type="number" min={0} className="w-28" value={r.fee} onChange={e => setRows(rows.map((x, k) => k === i ? { ...x, fee: e.target.value } : x))} aria-label="Delivery price in naira" /></div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => setRows(rows.filter((_, k) => k !== i))} aria-label="Remove area"><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => setRows([...rows, { name: "", fee: "" }])}><Plus className="mr-1 h-4 w-4" /> Add an area</Button>
            </div>
          </div>
          <h2 className="pt-2 font-semibold">How shoppers pay</h2>
          <div className="rounded-lg bg-surface-container-low p-3 text-sm">
            <strong>Pay online (Paystack): </strong>{store.onlinePayments ? "on" : "off until you add a bank account below."}
          </div>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>Pay on delivery or pick-up<span className="block text-xs text-muted-foreground">You accept each order, then mark it paid when you're paid. Items are held for 48 hours.</span></span>
            <Switch checked={cod} onCheckedChange={setCod} />
          </label>
          <Button disabled={busy} onClick={saveDelivery} className="h-11 w-full bg-accent text-accent-foreground">Save delivery and payment options</Button>
        </section>

        <Payout store={store} isOwner={isOwner} onSaved={put} />

        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">WhatsApp (optional)</h2>
          <p className="text-sm text-muted-foreground">Shoppers order through the bag. Turn this on to also show a WhatsApp button on your website.</p>
          <div><Label>WhatsApp number</Label><Input value={wa} onChange={e => setWa(e.target.value)} placeholder="08012345678" inputMode="tel" /></div>
          <label className="flex items-center justify-between gap-3 text-sm"><span>Show WhatsApp on my website</span><Switch checked={waOn} onCheckedChange={setWaOn} /></label>
          <Button disabled={busy} variant="outline" className="h-11 w-full"
            onClick={() => run(() => api.saveStore({ whatsapp: wa.trim() || null, whatsappEnabled: waOn && !!wa.trim() } as never), "Saved")}>Save WhatsApp</Button>
        </section>
      </div>
    </AdminLayout>
  );
}

function Payout({ store, isOwner, onSaved }: { store: Store; isOwner: boolean; onSaved: (s: Store) => void }) {
  const [editing, setEditing] = useState(!store.payout);
  const { data: banks = [], error } = useQuery({ queryKey: ["banks"], queryFn: api.listBanks, enabled: isOwner && editing, staleTime: 3600000 });
  const [bank, setBank] = useState("");
  const [number, setNumber] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function check() {
    setBusy(true); setName("");
    try { setName((await api.resolveAccount(bank, number)).accountName); } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  }
  async function save() {
    setBusy(true);
    try {
      onSaved(await api.savePayout({ bankCode: bank, accountNumber: number, password }));
      toast.success("Payout account saved"); setEditing(false); setPassword(""); setNumber(""); setName("");
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
      <h2 className="font-semibold">Where your online sales are paid</h2>
      {store.payout && !editing && (
        <div className="text-sm">{store.payout.bankName}, account ending {store.payout.last4}<div className="text-muted-foreground">{store.payout.accountName}</div></div>
      )}
      {!isOwner ? <p className="text-sm text-muted-foreground">Only the owner can set or change the bank account.</p> : !editing ? (
        <Button variant="outline" onClick={() => setEditing(true)}>Change bank account</Button>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">Paystack pays each online sale into this account, minus its own fee (1.5% + ₦100; the ₦100 is waived under ₦2,500, and the fee is capped at ₦2,000). Thousnd Business takes nothing.</p>
          {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
          <div><Label>Bank</Label>
            <select value={bank} onChange={e => { setBank(e.target.value); setName(""); }} className="mt-1 h-11 w-full rounded-md border bg-background px-3 text-sm">
              <option value="">Choose your bank</option>{banks.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}
            </select></div>
          <div><Label>Account number</Label><Input inputMode="numeric" maxLength={10} value={number} onChange={e => { setNumber(e.target.value.replace(/\D/g, "")); setName(""); }} /></div>
          {name ? (
            <>
              <div className="rounded-lg bg-surface-container-low p-3 text-sm">Account name: <strong>{name}</strong>. Is this you?</div>
              <div><Label>Your password, to confirm</Label><Input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></div>
              <Button disabled={busy || !password} onClick={save} className="h-11 w-full bg-accent text-accent-foreground">Yes, save this account</Button>
            </>
          ) : (
            <Button disabled={busy || !bank || number.length !== 10} onClick={check} className="h-11 w-full">Check account name</Button>
          )}
          {store.payout && <Button variant="ghost" className="w-full" onClick={() => setEditing(false)}>Cancel</Button>}
        </div>
      )}
    </section>
  );
}
