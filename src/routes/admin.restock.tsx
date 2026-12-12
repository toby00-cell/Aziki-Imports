import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, type RestockItem } from "@/services/api";

export const Route = createFileRoute("/admin/restock")({ component: RestockPage });

const LEAD = [{ v: 3, t: "3 days" }, { v: 7, t: "A week" }, { v: 14, t: "2 weeks" }, { v: 30, t: "A month" }];
const COVER = [{ v: 14, t: "2 weeks" }, { v: 30, t: "A month" }, { v: 60, t: "2 months" }];

function RestockPage() {
  const [lead, setLead] = useState(7);
  const [cover, setCover] = useState(30);
  const q = useQuery({ queryKey: ["restock", lead, cover], queryFn: () => api.getRestock(lead, cover), retry: false });
  const r = q.data;
  const locked = !!(q.error as { upgrade?: boolean } | null)?.upgrade;

  if (locked) {
    return (
      <AdminLayout title="Restock">
        <div className="mx-auto grid max-w-md place-items-center gap-3 rounded-xl border bg-card p-10 text-center shadow-sm">
          <span className="material-symbols-outlined text-primary" style={{ fontSize: 36 }}>lock</span>
          <p className="text-sm text-on-surface-variant">{(q.error as Error).message}</p>
          <Link to="/admin/billing" className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">See plans</Link>
        </div>
      </AdminLayout>
    );
  }

  const items = r?.items ?? [];
  const now = items.filter(i => i.status === "OUT" || i.status === "ORDER_NOW");
  const soon = items.filter(i => i.status === "ORDER_SOON");
  const stuck = items.filter(i => i.status === "SLOW" || i.status === "TOO_MUCH");
  const fine = items.filter(i => i.status === "OK");

  const copyList = async () => {
    const lines = [...now, ...soon].filter(i => i.suggested > 0).map(i => `${i.name}: ${i.suggested} ${i.unit}`);
    if (!lines.length) return;
    try { await navigator.clipboard.writeText(`Order list\n${lines.join("\n")}`); toast.success("Order list copied. Paste it into WhatsApp."); }
    catch { toast.error("Could not copy. Select the items and copy them by hand."); }
  };

  return (
    <AdminLayout title="Restock">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-end gap-4">
          <Pick label="Your supplier takes about" value={lead} onChange={setLead} options={LEAD} />
          <Pick label="Buy enough for" value={cover} onChange={setCover} options={COVER} />
        </div>

        {q.isLoading && <div className="skeleton h-40 w-full rounded-xl" />}
        {q.error && <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Could not load this. Please refresh.</div>}

        {r && items.length === 0 && (
          <div className="rounded-xl border bg-card p-8 text-center">
            <p className="font-semibold">Nothing to advise on yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-on-surface-variant">Advice comes from your sales. Record sales and stock, and give it a week or two to learn how fast things move.</p>
          </div>
        )}

        {r && items.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Tile label="Money in stock" value={formatMoney(r.summary.tiedUp)} note={r.summary.withoutCost ? `${r.summary.withoutCost} items have no cost price, so they are not counted` : "At what you paid"} />
              <Tile label="To order" value={String(r.summary.toOrderCount)} note={r.summary.orderCost ? `About ${formatMoney(r.summary.orderCost)} at cost` : undefined} hot={r.summary.urgentCount > 0} />
              <Tile label="Not selling" value={formatMoney(r.summary.stuckTiedUp)} note={`${r.summary.stuckCount} ${r.summary.stuckCount === 1 ? "item" : "items"}, money sitting on the shelf`} />
            </div>

            {now.length + soon.length > 0 && (
              <div className="flex justify-end"><button onClick={copyList} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-ink-foreground"><span className="material-symbols-outlined" style={{ fontSize: 18 }}>content_copy</span>Copy order list</button></div>
            )}

            <Group title="Order now" hint="Out of stock, or will run out before a delivery can arrive." rows={now} tone="hot" />
            <Group title="Order soon" hint="Fine for now, but running low within the next week or so." rows={soon} />
            <Group title="Money sitting on the shelf" hint="Not selling, or far more than you need." rows={stuck} />
            {fine.length > 0 && <details className="rounded-xl border bg-card"><summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Fine for now ({fine.length})</summary><Rows rows={fine} /></details>}

            <p className="text-xs text-on-surface-variant">Based on what left your shelves in the last {r.summary.windowDays} days. Stock counts and new deliveries are not treated as sales. It is an estimate: holidays, price changes and a bad week can all move it.</p>
          </>
        )}
      </div>
    </AdminLayout>
  );
}

function Pick({ label, value, onChange, options }: { label: string; value: number; onChange: (v: number) => void; options: { v: number; t: string }[] }) {
  return (
    <label className="text-sm">
      <span className="mb-1 block text-xs font-semibold text-on-surface-variant">{label}</span>
      <select value={value} onChange={e => onChange(Number(e.target.value))} className="h-11 rounded-md border border-input bg-background px-3 text-sm">
        {options.map(o => <option key={o.v} value={o.v}>{o.t}</option>)}
      </select>
    </label>
  );
}

function Tile({ label, value, note, hot }: { label: string; value: string; note?: string; hot?: boolean }) {
  return (
    <div className={`rounded-xl border bg-card p-4 ${hot ? "border-primary" : ""}`}>
      <div className="figure-label">{label}</div>
      <div className="num-display text-2xl font-bold">{value}</div>
      {note && <div className="mt-1 text-xs text-on-surface-variant">{note}</div>}
    </div>
  );
}

function Group({ title, hint, rows, tone }: { title: string; hint: string; rows: RestockItem[]; tone?: "hot" }) {
  if (!rows.length) return null;
  return (
    <section>
      <h2 className="text-base font-semibold">{title} <span className="text-sm font-normal text-on-surface-variant">({rows.length})</span></h2>
      <p className="mb-2 text-xs text-on-surface-variant">{hint}</p>
      <div className={`overflow-hidden rounded-xl border bg-card ${tone === "hot" ? "border-primary" : ""}`}><Rows rows={rows} /></div>
    </section>
  );
}

function when(i: RestockItem) {
  if (i.status === "OUT") return "Out of stock";
  if (i.status === "SLOW") return i.lastSoldAt ? "Has not sold lately" : "No sales yet";
  if (i.daysLeft == null) return "";
  if (i.daysLeft <= 0) return "Runs out today";
  return `Runs out in about ${i.daysLeft} ${i.daysLeft === 1 ? "day" : "days"}`;
}

function Rows({ rows }: { rows: RestockItem[] }) {
  return (
    <ul className="divide-y">
      {rows.map(i => (
        <li key={i.id} className="flex items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <div className="truncate font-semibold">{i.name}</div>
            <div className="text-sm text-on-surface-variant">
              {i.onHand} {i.unit} left{i.perWeek > 0 ? `, sells about ${i.perWeek} a week` : ""}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
              <span className={`chip ${i.status === "OUT" || i.status === "ORDER_NOW" ? "chip-primary" : "chip-neutral"}`}>{when(i)}</span>
              {i.trend === "UP" && <span className="chip chip-success">Selling faster</span>}
              {i.trend === "DOWN" && <span className="chip chip-neutral">Slowing down</span>}
              {i.lowConfidence && <span className="chip chip-warn">Rough guess, not much history</span>}
              {(i.status === "SLOW" || i.status === "TOO_MUCH") && i.tiedUp != null && <span className="chip chip-neutral">{formatMoney(i.tiedUp)} tied up</span>}
            </div>
          </div>
          {i.suggested > 0 && (
            <div className="shrink-0 text-right">
              <div className="figure-label">Order</div>
              <div className="num-display text-lg font-bold">{i.suggested}</div>
              <div className="text-xs text-on-surface-variant">{i.unit}{i.orderCost != null ? ` · ${formatMoney(i.orderCost)}` : ""}</div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
