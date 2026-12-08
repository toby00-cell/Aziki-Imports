import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, relTime, type MonitorSettings } from "@/services/api";
import { fromKobo, toKobo } from "@/lib/naira";
import { showError } from "@/lib/errors";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin/activity")({ component: ActivityPage });

const TABS = [{ key: "today", label: "Today" }, { key: "feed", label: "Feed" }, { key: "staff", label: "Team" }, { key: "settings", label: "Alerts" }] as const;
type Tab = (typeof TABS)[number]["key"];

const TYPES = [
  { key: "", label: "Everything" }, { key: "SALE", label: "Sales" }, { key: "INVOICE", label: "Invoices" }, { key: "PAYMENT", label: "Payments" },
  { key: "VOID", label: "Voids" }, { key: "WITHDRAWAL", label: "Stock out" }, { key: "STOCK_IN", label: "Stock in" }, { key: "PRICE", label: "Prices" },
  { key: "ORDER", label: "Orders" }, { key: "LOGIN", label: "Sign-ins" }, { key: "TEAM", label: "Team" },
];
const ICON: Record<string, string> = {
  SALE: "point_of_sale", INVOICE: "request_quote", PAYMENT: "payments", PAYMENT_REMOVED: "money_off", VOID: "block", WITHDRAWAL: "call_made",
  STOCK_IN: "call_received", PRICE: "sell", LOGIN: "login", TEAM: "group", ORDER: "receipt_long",
};

function isUpgrade(e: unknown) { return !!(e as { upgrade?: boolean } | null)?.upgrade; }

function Upgrade({ text }: { text: string }) {
  return (
    <div className="grid place-items-center gap-3 rounded-xl border bg-card p-10 text-center shadow-sm">
      <span className="material-symbols-outlined text-primary" style={{ fontSize: 36 }}>lock</span>
      <p className="max-w-sm text-sm text-on-surface-variant">{text}</p>
      <Link to="/admin/billing" className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">See plans</Link>
    </div>
  );
}

function ActivityPage() {
  const [tab, setTab] = useState<Tab>("today");
  return (
    <AdminLayout title="Activity">
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${tab === t.key ? "bg-primary text-primary-foreground" : "bg-surface-container text-on-surface-variant"}`}>{t.label}</button>
        ))}
      </div>
      {tab === "today" && <Today onFeed={() => setTab("feed")} />}
      {tab === "feed" && <Feed />}
      {tab === "staff" && <Team />}
      {tab === "settings" && <Alerts />}
    </AdminLayout>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "bad" }) {
  return (
    <div className="rounded-xl border bg-card p-3 shadow-sm">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`font-bold ${tone === "bad" ? "text-destructive" : ""}`}>{value}</div>
    </div>
  );
}

function Today({ onFeed }: { onFeed: () => void }) {
  const summary = useQuery({ queryKey: ["monitor", "summary"], queryFn: () => api.daySummary(), retry: false });
  const flagged = useQuery({ queryKey: ["monitor", "flagged"], queryFn: () => api.activityFeed({ watch: true }), enabled: !summary.error, retry: false });
  if (summary.error) return isUpgrade(summary.error) ? <Upgrade text={(summary.error as Error).message} /> : <Failed />;
  const s = summary.data;
  return (
    <div className="space-y-4">
      {!s ? <div className="skeleton h-40 w-full rounded-xl" /> : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Sales today" value={`${s.sales} · ${formatMoney(s.salesTotal)}`} />
          <Stat label="Money received" value={formatMoney(s.cashIn)} />
          <Stat label="Of that, cash" value={formatMoney(s.cashInHand)} />
          <Stat label="Owed to you" value={formatMoney(s.owed)} />
          <Stat label="Overdue" value={formatMoney(s.overdue)} tone={s.overdue ? "bad" : undefined} />
          <Stat label="Store orders" value={String(s.orders)} />
          <Stat label="Voided" value={String(s.voids)} tone={s.voids ? "bad" : undefined} />
          <Stat label="To look at" value={String(s.flagged)} tone={s.flagged ? "bad" : undefined} />
          <Stat label="Low on stock" value={String(s.lowStock)} tone={s.lowStock ? "bad" : undefined} />
        </div>
      )}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Worth a look</h2>
          <button onClick={onFeed} className="text-sm font-semibold text-primary">Full feed</button>
        </div>
        {flagged.isLoading ? <div className="skeleton h-16 w-full rounded-xl" /> : flagged.data && flagged.data.items.length > 0 ? (
          <div className="space-y-2">{flagged.data.items.slice(0, 8).map(i => <Row key={i.id} item={i} />)}</div>
        ) : <p className="rounded-xl border bg-card p-4 text-sm text-on-surface-variant">Nothing unusual lately.</p>}
      </section>
    </div>
  );
}

function Failed() {
  return <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Could not load this. Please refresh.</div>;
}

function Row({ item }: { item: import("@/services/api").ActivityItem }) {
  return (
    <div className={`flex gap-3 rounded-xl border bg-card p-3 shadow-sm ${item.watch ? "border-destructive/40" : ""}`}>
      <span className={`material-symbols-outlined shrink-0 ${item.watch ? "text-destructive" : "text-on-surface-variant"}`}>{ICON[item.type] ?? "info"}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm">{item.summary}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{relTime(item.at)}</p>
      </div>
    </div>
  );
}

function Feed() {
  const [type, setType] = useState("");
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const q = useInfiniteQuery({
    queryKey: ["monitor", "feed", type, onlyFlagged],
    queryFn: ({ pageParam }) => api.activityFeed({ type: type || undefined, watch: onlyFlagged, before: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: p => (p.more ? p.items[p.items.length - 1]?.id : undefined),
    retry: false,
  });
  if (q.error) return isUpgrade(q.error) ? <Upgrade text={(q.error as Error).message} /> : <Failed />;
  const items = q.data?.pages.flatMap(p => p.items) ?? [];
  return (
    <div>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {TYPES.map(t => (
          <button key={t.key} onClick={() => setType(t.key)}
            className={`min-h-9 shrink-0 rounded-full px-3 text-xs font-semibold ${type === t.key ? "bg-primary text-primary-foreground" : "bg-surface-container text-on-surface-variant"}`}>{t.label}</button>
        ))}
      </div>
      <label className="mb-3 flex min-h-10 items-center gap-2 text-sm">
        <input type="checkbox" checked={onlyFlagged} onChange={e => setOnlyFlagged(e.target.checked)} className="h-4 w-4" /> Only things worth a look
      </label>
      {q.isLoading ? <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-16 w-full rounded-xl" />)}</div>
        : items.length === 0 ? <p className="rounded-xl border bg-card p-6 text-center text-sm text-on-surface-variant">Nothing recorded yet. Sales, payments, stock movements and price changes will show up here as they happen.</p>
        : (
          <div className="space-y-2">
            {items.map(i => <Row key={i.id} item={i} />)}
            {q.hasNextPage && (
              <button onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage} className="min-h-11 w-full rounded-full border text-sm font-semibold">
                {q.isFetchingNextPage ? "Loading…" : "Load more"}
              </button>
            )}
          </div>
        )}
    </div>
  );
}

function Team() {
  const [days, setDays] = useState(7);
  const iso = (d: Date) => new Date(d.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10); // Lagos is UTC+1
  const from = iso(new Date(Date.now() - (days - 1) * 86400000));
  const q = useQuery({ queryKey: ["monitor", "staff", days], queryFn: () => api.staffReport(from, iso(new Date())), retry: false });
  if (q.error) return isUpgrade(q.error) ? <Upgrade text={(q.error as Error).message} /> : <Failed />;
  return (
    <div>
      <div className="mb-3 flex gap-2">
        {[1, 7, 30].map(d => (
          <button key={d} onClick={() => setDays(d)}
            className={`min-h-9 rounded-full px-3 text-xs font-semibold ${days === d ? "bg-primary text-primary-foreground" : "bg-surface-container text-on-surface-variant"}`}>{d === 1 ? "Today" : `${d} days`}</button>
        ))}
      </div>
      {q.isLoading ? <div className="skeleton h-32 w-full rounded-xl" /> : q.data!.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-center text-sm text-on-surface-variant">No team activity in this period.</p>
      ) : (
        <div className="space-y-3">
          {q.data!.map(p => (
            <div key={p.userId} className="rounded-xl border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{p.name}</p>
                {p.flagged > 0 && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">{p.flagged} to look at</span>}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <span className="text-on-surface-variant">Sales</span><span className="text-right">{p.sales} · {formatMoney(p.salesTotal)}</span>
                <span className="text-on-surface-variant">Payments taken</span><span className="text-right">{p.payments} · {formatMoney(p.paymentsTotal)}</span>
                <span className="text-on-surface-variant">Voids</span><span className="text-right">{p.voids}</span>
                <span className="text-on-surface-variant">Stock taken out</span><span className="text-right">{p.withdrawals}</span>
                <span className="text-on-surface-variant">Price changes</span><span className="text-right">{p.priceChanges}</span>
                <span className="text-on-surface-variant">Sign-ins</span><span className="text-right">{p.logins}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Alerts() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["monitor", "settings"], queryFn: () => api.getMonitorSettings(), retry: false });
  const [f, setF] = useState<MonitorSettings | null>(null);
  const [big, setBig] = useState("");
  useEffect(() => { if (q.data) { setF(q.data); setBig(q.data.bigAmount ? fromKobo(q.data.bigAmount) : ""); } }, [q.data]);
  const save = useMutation({
    mutationFn: (d: MonitorSettings) => api.saveMonitorSettings(d),
    onSuccess: d => { qc.setQueryData(["monitor", "settings"], d); toast.success("Saved"); },
    onError: showError,
  });
  if (q.error) return isUpgrade(q.error) ? <Upgrade text={(q.error as Error).message} /> : <Failed />;
  if (!f) return <div className="skeleton h-48 w-full rounded-xl" />;
  const submit = () => {
    const bigKobo = big.trim() === "" ? 0 : toKobo(big);
    if (bigKobo === null) return toast.error("Enter the large amount as a number, or leave it empty.");
    save.mutate({ ...f, bigAmount: bigKobo });
  };
  return (
    <div className="space-y-4 rounded-xl border bg-card p-4 shadow-sm">
      <p className="text-sm text-on-surface-variant">You get a notice on your dashboard when any of these happen. Voids, removed payments and price changes always notify you.</p>
      <label className="block text-sm font-medium">Discount of at least (%)
        <Input className="mt-1 h-11" inputMode="numeric" value={f.discountPercent} onChange={e => setF({ ...f, discountPercent: Math.min(100, Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0)) })} />
        <span className="text-xs text-muted-foreground">0 turns it off</span>
      </label>
      <label className="block text-sm font-medium">Large sale or payment of at least (₦)
        <Input className="mt-1 h-11" inputMode="decimal" placeholder="Off" value={big} onChange={e => setBig(e.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">Opens<Input className="mt-1 h-11" type="time" value={f.opens} onChange={e => setF({ ...f, opens: e.target.value })} /></label>
        <label className="block text-sm font-medium">Closes<Input className="mt-1 h-11" type="time" value={f.closes} onChange={e => setF({ ...f, closes: e.target.value })} /></label>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={f.afterHours} onChange={e => setF({ ...f, afterHours: e.target.checked })} /> Tell me when the team works outside these hours</label>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={f.dailySummary} onChange={e => setF({ ...f, dailySummary: e.target.checked })} /> Send me a summary of the day after closing</label>
      <button onClick={submit} disabled={save.isPending} className="min-h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60">{save.isPending ? "Saving…" : "Save"}</button>
    </div>
  );
}
