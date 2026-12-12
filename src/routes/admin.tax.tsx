import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, type TaxDeadline, type TaxProfile, type TaxReport } from "@/services/api";

export const Route = createFileRoute("/admin/tax")({ component: TaxPage });

const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "Something went wrong");
const day = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function TaxPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["tax"], queryFn: api.getTax, retry: false });
  const [editing, setEditing] = useState(false);
  const locked = !!(q.error as { upgrade?: boolean } | null)?.upgrade;
  const r = q.data;
  const set = (d: TaxReport) => { qc.setQueryData(["tax"], d); qc.invalidateQueries({ queryKey: ["alerts"] }); };
  const save = useMutation({ mutationFn: api.saveTaxProfile, onSuccess: (d) => { set(d); setEditing(false); toast.success("Saved"); }, onError: fail });
  const tick = useMutation({ mutationFn: (v: { key: string; done: boolean }) => api.checkTax(v.key, v.done), onSuccess: set, onError: fail });

  return (
    <AdminLayout title="Tax">
      {locked ? (
        <div className="mx-auto grid max-w-md place-items-center gap-3 rounded-xl border bg-card p-10 text-center shadow-sm">
          <span className="material-symbols-outlined text-primary" style={{ fontSize: 36 }}>lock</span>
          <p className="text-sm text-on-surface-variant">{(q.error as Error).message}</p>
          <Link to="/admin/billing" className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">See plans</Link>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          {q.isLoading && <p className="text-sm text-on-surface-variant">Loading…</p>}
          {r && (!r.profile || editing) && <Questions initial={r.profile} busy={save.isPending} onSave={(d) => save.mutate(d)} onCancel={r.profile ? () => setEditing(false) : undefined} />}
          {r && r.profile && !editing && (
            <>
              <Turnover r={r} />
              <Dates items={r.deadlines} busy={tick.isPending} onTick={(key, done) => tick.mutate({ key, done })} />
              <Checklist r={r} busy={tick.isPending} onTick={(key, done) => tick.mutate({ key, done })} />
              <div className="flex justify-end"><button onClick={() => setEditing(true)} className="min-h-10 rounded-full bg-surface-container px-4 text-sm font-semibold">Change my answers</button></div>
            </>
          )}
          {r && (
            <p className="text-xs leading-relaxed text-on-surface-variant">
              This is a checklist built from published rules, last checked {day(r.rulesCheckedOn)}. It is not tax advice. The rules changed on 1 January 2026, so confirm what applies to you with your accountant or the Nigeria Revenue Service.
              {" "}Sources: {r.sources.map((s, i) => <span key={s.url}>{i > 0 && ", "}<a href={s.url} target="_blank" rel="noreferrer" className="underline">{s.title}</a></span>)}.
            </p>
          )}
        </div>
      )}
    </AdminLayout>
  );
}

function Card({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <section className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold">{title}</h2>
      {hint && <p className="mt-1 text-sm text-on-surface-variant">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Yes({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <fieldset className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
      <legend className="sr-only">{label}</legend>
      <span className="text-sm font-medium" aria-hidden>{label}</span>
      <div className="flex gap-2">
        {[true, false].map((v) => (
          <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
            className={`min-h-11 min-w-20 rounded-full px-5 text-sm font-semibold ${value === v ? "bg-ink text-ink-foreground" : "bg-surface-container"}`}>{v ? "Yes" : "No"}</button>
        ))}
      </div>
    </fieldset>
  );
}

function Questions({ initial, busy, onSave, onCancel }: { initial: TaxProfile | null; busy: boolean; onSave: (d: TaxProfile) => void; onCancel?: () => void }) {
  const [p, setP] = useState<TaxProfile>(initial ?? { structure: "SOLE", vatRegistered: false, paysStaff: false, withholds: false, yearEndMonth: 12 });
  return (
    <Card title="Tell us about your business" hint="Four quick answers decide which dates and checks we show. You can change them later.">
      <form onSubmit={(e) => { e.preventDefault(); onSave(p); }} className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
          <span className="text-sm font-medium">Is it a registered company, or a business in your own name?</span>
          <select value={p.structure} onChange={(e) => setP({ ...p, structure: e.target.value as TaxProfile["structure"] })} aria-label="Company or own name" className="min-h-11 rounded-lg border bg-background px-3 text-sm">
            <option value="SOLE">Business in my own name</option><option value="COMPANY">Registered company</option>
          </select>
        </div>
        {p.structure === "COMPANY" && (
          <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
            <span className="text-sm font-medium">Which month does your financial year end?</span>
            <select value={p.yearEndMonth} onChange={(e) => setP({ ...p, yearEndMonth: Number(e.target.value) })} aria-label="Year end month" className="min-h-11 rounded-lg border bg-background px-3 text-sm">
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </div>
        )}
        <Yes label="Are you registered to charge VAT?" value={p.vatRegistered} onChange={(v) => setP({ ...p, vatRegistered: v })} />
        <Yes label="Do you pay staff a salary?" value={p.paysStaff} onChange={(v) => setP({ ...p, paysStaff: v })} />
        <Yes label="Do you hold back tax when you pay suppliers?" value={p.withholds} onChange={(v) => setP({ ...p, withholds: v })} />
        <div className="flex gap-2">
          <button type="submit" disabled={busy} className="min-h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Saving…" : "Save answers"}</button>
          {onCancel && <button type="button" onClick={onCancel} className="min-h-11 rounded-full bg-surface-container px-5 text-sm font-semibold">Cancel</button>}
        </div>
      </form>
    </Card>
  );
}

function Turnover({ r }: { r: TaxReport }) {
  const t = r.turnover;
  const pct = Math.min(100, t.percentOfLimit);
  return (
    <Card title="Where your sales stand">
      <p className="text-sm">Sales in the last 12 months, without VAT: <strong>{formatMoney(t.last12Months)}</strong></p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-container" role="img" aria-label={`${t.percentOfLimit}% of the ${formatMoney(t.smallBusinessLimit)} small business limit`}>
        <div className={`h-full ${t.withinSmallBusinessLimit ? "bg-primary" : "bg-destructive"}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-sm text-on-surface-variant">
        {t.withinSmallBusinessLimit
          ? `That is ${t.percentOfLimit}% of ${formatMoney(t.smallBusinessLimit)}. A business at or under this (with fixed assets under ₦250 million) is generally treated as small: no company income tax, and no need to charge VAT.`
          : `That is over ${formatMoney(t.smallBusinessLimit)}, so the small business relief is unlikely to apply. Talk to your accountant about company income tax and VAT.`}
      </p>
      <p className="mt-1 text-xs text-on-surface-variant">Some guides give {formatMoney(t.otherVatLimit)} as the VAT limit instead. Confirm which applies to you. This counts only sales recorded in Thousnd Business.</p>
    </Card>
  );
}

function when(d: TaxDeadline) {
  if (d.daysLeft === 0) return "Due today";
  if (d.daysLeft > 0) return `In ${d.daysLeft} ${d.daysLeft === 1 ? "day" : "days"}`;
  return `${-d.daysLeft} ${d.daysLeft === -1 ? "day" : "days"} late`;
}

function Dates({ items, busy, onTick }: { items: TaxDeadline[]; busy: boolean; onTick: (key: string, done: boolean) => void }) {
  return (
    <Card title="Dates to keep" hint="Plan to file a day or two early. If a date falls on a weekend, file on the working day before.">
      {items.length === 0 && <p className="text-sm text-on-surface-variant">Nothing is due in the next three months for the answers you gave.</p>}
      <ul className="divide-y">
        {items.map((d) => {
          const late = !d.filed && d.daysLeft < 0;
          return (
            <li key={d.key} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className={`text-sm font-semibold ${d.filed ? "text-on-surface-variant line-through" : ""}`}>{d.title}</p>
                <p className="text-xs text-on-surface-variant">{d.detail}</p>
                <p className={`mt-1 text-xs font-semibold ${late ? "text-destructive" : ""}`}>
                  {d.filed ? "Done" : when(d)}{" · "}{day(d.planBy)}{d.weekend ? ` (the ${day(d.date)} is a weekend)` : ""}
                </p>
              </div>
              <button onClick={() => onTick(d.key, !d.filed)} disabled={busy} className="min-h-10 shrink-0 rounded-full bg-surface-container px-4 text-sm font-semibold disabled:opacity-50">{d.filed ? "Undo" : "Mark done"}</button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Checklist({ r, busy, onTick }: { r: TaxReport; busy: boolean; onTick: (key: string, done: boolean) => void }) {
  const done = r.checklist.filter((i) => i.done).length;
  return (
    <Card title={`Ready for tax time: ${done} of ${r.checklist.length}`}>
      <ul className="divide-y">
        {r.checklist.map((i) => (
          <li key={i.key} className="flex items-start gap-3 py-3">
            <span className={`material-symbols-outlined mt-0.5 ${i.done ? "text-primary" : "text-on-surface-variant"}`} aria-hidden style={{ fontSize: 22 }}>{i.done ? "check_circle" : "radio_button_unchecked"}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{i.title}<span className="sr-only">{i.done ? ", done" : ", not done"}</span></p>
              <p className="text-xs text-on-surface-variant">{i.detail}</p>
              {i.link && !i.done && <Link to={i.link} className="mt-1 inline-block text-xs font-semibold underline">Open</Link>}
            </div>
            {!i.auto && <button onClick={() => onTick(i.key, !i.done)} disabled={busy} className="min-h-10 shrink-0 rounded-full bg-surface-container px-4 text-sm font-semibold disabled:opacity-50">{i.done ? "Undo" : "Mark done"}</button>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
