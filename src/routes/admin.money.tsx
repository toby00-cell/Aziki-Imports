import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, type BillRow, type Forecast } from "@/services/api";
import { fromKobo, toKobo } from "@/lib/naira";

export const Route = createFileRoute("/admin/money")({ component: MoneyPage });

const CATEGORY: Record<string, string> = {
  RENT: "Rent", SALARIES: "Salaries", TRANSPORT: "Transport", POWER: "Power and fuel", STOCK: "Stock bought", MARKETING: "Marketing", TAX: "Tax", SUPPLIES: "Shop supplies", OTHER: "Other",
};
const lagosToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
const thisMonth = () => lagosToday().slice(0, 7);
const shift = (month: string, by: number) => { const [y, m] = month.split("-").map(Number); const d = new Date(Date.UTC(y, m - 1 + by, 1)); return d.toISOString().slice(0, 7); };
const monthName = (m: string) => new Date(m + "-01T12:00:00Z").toLocaleDateString("en-NG", { month: "long", year: "numeric", timeZone: "UTC" });
const dayName = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });
const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "Something went wrong");

function MoneyPage() {
  const [tab, setTab] = useState<"overview" | "expenses" | "bills">("overview");
  const settings = useQuery({ queryKey: ["money", "settings"], queryFn: api.getMoneySettings, retry: false });
  const locked = !!(settings.error as { upgrade?: boolean } | null)?.upgrade;

  return (
    <AdminLayout title="Money">
      {locked ? (
        <div className="mx-auto grid max-w-md place-items-center gap-3 rounded-xl border bg-card p-10 text-center shadow-sm">
          <span className="material-symbols-outlined text-primary" style={{ fontSize: 36 }}>lock</span>
          <p className="text-sm text-on-surface-variant">{(settings.error as Error).message}</p>
          <Link to="/admin/billing" className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">See plans</Link>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="flex gap-2">
            {([["overview", "Overview"], ["expenses", "Expenses"], ["bills", "Bills to pay"]] as const).map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k}
                className={`min-h-10 rounded-full px-4 text-sm font-semibold ${tab === k ? "bg-ink text-ink-foreground" : "bg-surface-container text-on-surface-variant"}`}>{label}</button>
            ))}
          </div>
          {tab === "overview" && <Overview />}
          {tab === "expenses" && <Expenses />}
          {tab === "bills" && <Bills />}
        </div>
      )}
    </AdminLayout>
  );
}

// ---- Overview -----------------------------------------------------------------------------------

function Overview() {
  const qc = useQueryClient();
  const forecast = useQuery({ queryKey: ["money", "forecast"], queryFn: api.getForecast, retry: false });
  const settings = useQuery({ queryKey: ["money", "settings"], queryFn: api.getMoneySettings });
  const month = thisMonth();
  const summary = useQuery({ queryKey: ["money", "summary", month], queryFn: () => api.getMonthSummary(month) });
  const [cash, setCash] = useState("");
  const forecastLocked = !!(forecast.error as { upgrade?: boolean } | null)?.upgrade;
  const s = settings.data;

  const saveCash = async () => {
    const kobo = toKobo(cash);
    if (kobo == null) return toast.error("Enter an amount in numbers, like 250000");
    try { await api.saveMoneySettings({ cashOnHand: kobo }); setCash(""); qc.invalidateQueries({ queryKey: ["money"] }); toast.success("Cash updated"); } catch (e) { fail(e); }
  };

  return (
    <>
      <section className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Money you have right now</h2>
        <p className="mt-0.5 text-xs text-on-surface-variant">Cash, bank and mobile money together. Update it whenever you can, since the forecast starts from this number.</p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="min-w-0">
            <div className="num-display text-2xl font-bold">{s?.cashOnHand != null ? formatMoney(s.cashOnHand) : "Not set"}</div>
            {s?.asOf && <div className={`text-xs ${s.stale ? "text-destructive" : "text-on-surface-variant"}`}>As of {dayName(s.asOf)}{s.stale ? ". Out of date, please update." : ""}</div>}
          </div>
          <div className="flex flex-1 items-center gap-2" style={{ minWidth: 220 }}>
            <input inputMode="decimal" value={cash} onChange={e => setCash(e.target.value)} placeholder="New amount (₦)" className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm" aria-label="Money you have now" />
            <button onClick={saveCash} className="min-h-11 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Save</button>
          </div>
        </div>
      </section>

      {forecastLocked ? (
        <div className="rounded-xl border bg-card p-5">
          <p className="font-semibold">Will you have enough money next month?</p>
          <p className="mt-1 text-sm text-on-surface-variant">{(forecast.error as Error).message}</p>
          <Link to="/admin/billing" className="mt-3 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">See plans</Link>
        </div>
      ) : forecast.data && <ForecastCard f={forecast.data} />}

      {summary.data && (
        <section className="rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">This month so far</h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <Line label="Sales" value={formatMoney(summary.data.sales)} />
            <Line label="Cost of what you sold" value={formatMoney(summary.data.costOfGoods)} />
            <Line label="Spending" value={formatMoney(summary.data.expenses - (summary.data.expensesByCategory.STOCK ?? 0))} />
            <Line label="Estimated profit" value={formatMoney(summary.data.profit)} strong />
            <Line label="Customers owe you" value={formatMoney(summary.data.owedToYou)} />
            <Line label="You owe" value={formatMoney(summary.data.youOwe)} />
          </dl>
          {summary.data.costUnknownLines > 0 && <p className="mt-3 text-xs text-on-surface-variant">{summary.data.costUnknownLines} sold items have no cost price, so the profit is higher than it really is. Add cost prices on the Products page.</p>}
          <p className="mt-2 text-xs text-on-surface-variant">Stock you buy is counted as the cost of what you sell, so it is not taken off again as spending.</p>
        </section>
      )}
    </>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <div><dt className="figure-label">{label}</dt><dd className={`num-display ${strong ? "text-lg font-bold" : "font-semibold"}`}>{value}</dd></div>;
}

function ForecastCard({ f }: { f: Forecast }) {
  if (!f.ready) {
    return <div className="rounded-xl border bg-card p-5 text-sm"><p className="font-semibold">Will you have enough money next month?</p><p className="mt-1 text-on-surface-variant">Enter the money you have right now above and we will work it out from your sales, invoices, bills and spending.</p></div>;
  }
  const headline = f.level === "SHORT" ? `Cash may run short around ${dayName(f.on!)}, about ${f.inDays} days from now.`
    : f.level === "TIGHT" ? `You should be fine, but if customers pay slowly or sales dip, cash gets tight around ${dayName(f.on!)}.`
    : `You should have enough money for the next 8 weeks. The lowest point is ${formatMoney(f.lowest.amount)} on ${dayName(f.lowest.date)}.`;
  const notes: Record<string, string> = {
    NO_SPENDING: "You have not recorded any spending in the last 30 days, so this may be too hopeful. Add your expenses to make it accurate.",
    NO_SALES: "No recent sales were found, so none are assumed.",
    STALE_CASH: "The cash figure is more than a week old. Update it for a better forecast.",
  };
  return (
    <section className={`rounded-xl border bg-card p-4 ${f.level === "SHORT" ? "border-destructive" : f.level === "TIGHT" ? "border-primary" : ""}`}>
      <h2 className="text-base font-semibold leading-snug">{headline}</h2>
      <Chart f={f} />
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Line label="Next 30 days: sales" value={formatMoney(f.next30.salesIn)} />
        <Line label="Invoices expected" value={formatMoney(f.next30.invoicesIn)} />
        <Line label="Bills due" value={formatMoney(f.next30.billsOut)} />
        <Line label="Everyday spending" value={formatMoney(f.next30.runningOut)} />
      </div>
      {f.owedOverdue > 0 && <p className="mt-3 text-sm">Customers are late on {formatMoney(f.owedOverdue)}. Chasing it is the quickest way to add cash.</p>}
      {f.youOweOverdue > 0 && <p className="mt-1 text-sm">You have {formatMoney(f.youOweOverdue)} of bills past their date. They are counted as paid tomorrow.</p>}
      {f.notes.map(n => <p key={n} className="mt-2 text-xs text-on-surface-variant">{notes[n]}</p>)}
      <p className="mt-2 text-xs text-on-surface-variant">An estimate from your records. Customers who are late are counted at a lower chance of paying, and the dashed line assumes slower customers and a quieter shop.</p>
    </section>
  );
}

function Chart({ f }: { f: Extract<Forecast, { ready: true }> }) {
  const W = 640, H = 200, padL = 8, padR = 8, padT = 12, padB = 22;
  const pts = f.days;
  const all = [...pts.flatMap(p => [p.expected, p.cautious]), f.cash, f.minCash];
  const lo = Math.min(...all), hi = Math.max(...all);
  const span = hi - lo || 1;
  const x = (i: number) => padL + (i / (pts.length - 1)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - lo) / span) * (H - padT - padB);
  const line = (k: "expected" | "cautious") => pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join(" ");
  const zero = f.minCash >= lo && f.minCash <= hi ? y(f.minCash) : null;
  return (
    <div className="mt-3">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Forecast of money over the next 8 weeks" className="block h-auto w-full">
        {zero != null && <line x1={padL} x2={W - padR} y1={zero} y2={zero} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="2 3" />}
        {zero != null && lo < f.minCash && <rect x={padL} y={zero} width={W - padL - padR} height={H - padB - zero} fill="#B3261E" fillOpacity={0.07} />}
        <path d={line("cautious")} fill="none" stroke="#6B7280" strokeWidth={2} strokeDasharray="5 4" />
        <path d={line("expected")} fill="none" stroke="#1a1d21" strokeWidth={2.5} />
        <text x={padL} y={H - 6} fontSize="11" fill="currentColor" fillOpacity={0.6}>Today</text>
        <text x={W - padR} y={H - 6} fontSize="11" textAnchor="end" fill="currentColor" fillOpacity={0.6}>{dayName(pts[pts.length - 1].date)}</text>
      </svg>
      <div className="mt-1 flex flex-wrap gap-4 text-xs text-on-surface-variant">
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-0.5 w-5 bg-ink" />Expected</span>
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-gray-500" />If things go slower</span>
        <span>From {formatMoney(Math.max(lo, Math.min(hi, f.cash)))} today. Low {formatMoney(lo)}, high {formatMoney(hi)}</span>
      </div>
    </div>
  );
}

// ---- Expenses -----------------------------------------------------------------------------------

function Expenses() {
  const qc = useQueryClient();
  const [month, setMonth] = useState(thisMonth());
  const q = useQuery({ queryKey: ["money", "expenses", month], queryFn: () => api.getExpenses(month) });
  const [f, setF] = useState({ amount: "", category: "TRANSPORT", spentOn: lagosToday(), payee: "", note: "" });
  const refresh = () => qc.invalidateQueries({ queryKey: ["money"] });

  const add = async () => {
    const amount = toKobo(f.amount);
    if (amount == null || amount < 1) return toast.error("Enter the amount in numbers, like 2500");
    try {
      await api.addExpense({ amount, category: f.category, spentOn: f.spentOn, payee: f.payee.trim() || undefined, note: f.note.trim() || undefined });
      setF({ ...f, amount: "", payee: "", note: "" }); refresh(); toast.success("Expense saved");
    } catch (e) { fail(e); }
  };
  const remove = async (id: string) => { try { await api.deleteExpense(id); refresh(); } catch (e) { fail(e); } };

  return (
    <>
      <section className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Record an expense</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Amount (₦)"><input inputMode="decimal" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} className={inputCls} /></Field>
          <Field label="What for"><select value={f.category} onChange={e => setF({ ...f, category: e.target.value })} className={inputCls}>{Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Date"><input type="date" max={lagosToday()} value={f.spentOn} onChange={e => setF({ ...f, spentOn: e.target.value })} className={inputCls} /></Field>
          <Field label="Paid to (optional)"><input value={f.payee} onChange={e => setF({ ...f, payee: e.target.value })} className={inputCls} /></Field>
          <div className="sm:col-span-2"><Field label="Note (optional)"><input value={f.note} onChange={e => setF({ ...f, note: e.target.value })} className={inputCls} /></Field></div>
        </div>
        <button onClick={add} className="mt-3 min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Save expense</button>
      </section>

      <div className="flex items-center justify-between">
        <button onClick={() => setMonth(shift(month, -1))} className="min-h-10 rounded-full bg-surface-container px-4 text-sm font-semibold" aria-label="Earlier month">Earlier</button>
        <div className="text-center"><div className="font-semibold">{monthName(month)}</div>{q.data && <div className="text-xs text-on-surface-variant">{formatMoney(q.data.total)} spent</div>}</div>
        <button disabled={month >= thisMonth()} onClick={() => setMonth(shift(month, 1))} className="min-h-10 rounded-full bg-surface-container px-4 text-sm font-semibold disabled:opacity-40" aria-label="Later month">Later</button>
      </div>

      {q.data && q.data.items.length === 0 && <div className="rounded-xl border bg-card p-6 text-center text-sm text-on-surface-variant">Nothing recorded for {monthName(month)}.</div>}
      {q.data && q.data.items.length > 0 && (
        <ul className="divide-y rounded-xl border bg-card">
          {q.data.items.map(e => (
            <li key={e.id} className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="font-semibold">{CATEGORY[e.category] ?? e.category}{e.payee ? <span className="font-normal text-on-surface-variant"> to {e.payee}</span> : null}</div>
                <div className="text-xs text-on-surface-variant">{dayName(e.spentOn)}{e.note ? `. ${e.note}` : ""}{e.fromBill ? ". From a bill" : ""}</div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="num-display font-semibold">{formatMoney(e.amount)}</span>
                {!e.fromBill && <button onClick={() => remove(e.id)} className="text-xs font-semibold text-destructive" aria-label={`Delete expense of ${formatMoney(e.amount)}`}>Delete</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// ---- Bills --------------------------------------------------------------------------------------

const REPEAT: Record<string, string> = { WEEKLY: "Every week", MONTHLY: "Every month", YEARLY: "Every year" };

function Bills() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["money", "bills"], queryFn: api.getBills });
  const [f, setF] = useState({ payee: "", kind: "SUPPLIER", amount: "", dueOn: lagosToday(), repeat: "" });
  const refresh = () => qc.invalidateQueries({ queryKey: ["money"] });

  const add = async () => {
    const amount = toKobo(f.amount);
    if (!f.payee.trim()) return toast.error("Who is it for?");
    if (amount == null || amount < 1) return toast.error("Enter the amount in numbers, like 150000");
    try { await api.addBill({ payee: f.payee.trim(), kind: f.kind, amount, dueOn: f.dueOn, repeat: f.repeat || null }); setF({ ...f, payee: "", amount: "" }); refresh(); toast.success("Bill saved"); } catch (e) { fail(e); }
  };
  const pay = async (b: BillRow, part?: boolean) => {
    let amount: number | undefined;
    if (part) {
      const typed = window.prompt(`How much are you paying now? (₦, up to ${fromKobo(b.amount)})`);
      if (!typed) return;
      const kobo = toKobo(typed);
      if (kobo == null || kobo < 1 || kobo > b.amount) return toast.error("That amount does not work for this bill");
      amount = kobo;
    }
    try { await api.payBill(b, amount); refresh(); toast.success("Payment recorded as an expense"); } catch (e) { fail(e); }
  };
  const remove = async (b: BillRow) => { if (!window.confirm(`Delete the bill for ${b.payee}?`)) return; try { await api.deleteBill(b.id); refresh(); } catch (e) { fail(e); } };

  return (
    <>
      <section className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Add a bill</h2>
        <p className="mt-0.5 text-xs text-on-surface-variant">Money you owe a supplier, your rent, a loan repayment. It goes into the forecast on its due date.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Who is it for"><input value={f.payee} onChange={e => setF({ ...f, payee: e.target.value })} className={inputCls} /></Field>
          <Field label="Type"><select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })} className={inputCls}><option value="SUPPLIER">Supplier</option><option value="RENT">Rent</option><option value="OTHER">Other</option></select></Field>
          <Field label="Amount (₦)"><input inputMode="decimal" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} className={inputCls} /></Field>
          <Field label="Due on"><input type="date" value={f.dueOn} onChange={e => setF({ ...f, dueOn: e.target.value })} className={inputCls} /></Field>
          <Field label="Repeats"><select value={f.repeat} onChange={e => setF({ ...f, repeat: e.target.value })} className={inputCls}><option value="">Once</option><option value="WEEKLY">Every week</option><option value="MONTHLY">Every month</option><option value="YEARLY">Every year</option></select></Field>
        </div>
        <button onClick={add} className="mt-3 min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Save bill</button>
      </section>

      {q.data && (
        <section>
          <h2 className="mb-2 text-base font-semibold">To pay <span className="text-sm font-normal text-on-surface-variant">({formatMoney(q.data.totalOpen)})</span></h2>
          {q.data.open.length === 0 ? <div className="rounded-xl border bg-card p-6 text-center text-sm text-on-surface-variant">No bills waiting.</div> : (
            <ul className="divide-y rounded-xl border bg-card">
              {q.data.open.map(b => (
                <li key={b.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{b.payee}</div>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                        <span className={`chip ${b.overdue ? "chip-primary" : "chip-neutral"}`}>{b.overdue ? "Past due " : "Due "}{dayName(b.dueOn)}</span>
                        {b.repeat && <span className="chip chip-neutral">{REPEAT[b.repeat]}</span>}
                      </div>
                    </div>
                    <span className="num-display shrink-0 font-semibold">{formatMoney(b.amount)}</span>
                  </div>
                  <div className="mt-2 flex gap-2 text-sm">
                    <button onClick={() => pay(b)} className="min-h-10 rounded-full bg-ink px-4 font-semibold text-ink-foreground">Mark paid</button>
                    {!b.repeat && <button onClick={() => pay(b, true)} className="min-h-10 rounded-full bg-surface-container px-4 font-semibold">Part payment</button>}
                    <button onClick={() => remove(b)} className="ml-auto min-h-10 px-2 font-semibold text-destructive">Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {q.data.paid.length > 0 && (
            <details className="mt-4 rounded-xl border bg-card"><summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Paid recently ({q.data.paid.length})</summary>
              <ul className="divide-y">{q.data.paid.map(b => <li key={b.id} className="flex justify-between px-4 py-2.5 text-sm"><span>{b.payee}<span className="text-on-surface-variant"> paid {b.paidOn && dayName(b.paidOn)}</span></span><span className="num-display">{formatMoney(b.amount)}</span></li>)}</ul>
            </details>
          )}
        </section>
      )}
    </>
  );
}

const inputCls = "h-11 w-full rounded-md border border-input bg-background px-3 text-sm";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm"><span className="mb-1 block text-xs font-semibold text-on-surface-variant">{label}</span>{children}</label>;
}
