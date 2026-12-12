import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, type AccountantLink } from "@/services/api";

export const Route = createFileRoute("/admin/monthly-report")({ component: MonthlyReportPage });

const lagosToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
const shift = (month: string, by: number) => { const [y, m] = month.split("-").map(Number); return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7); };
const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "Something went wrong");
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "");

function MonthlyReportPage() {
  const current = lagosToday().slice(0, 7);
  const [month, setMonth] = useState(current);
  const report = useQuery({ queryKey: ["report", month], queryFn: () => api.getReport(month), retry: false });
  const locked = !!(report.error as { upgrade?: boolean } | null)?.upgrade;
  const r = report.data;
  const s = r?.summary;

  const print = useMutation({
    mutationFn: async () => {
      // Open the tab first, while the tap is still fresh, so the browser does not block it.
      const tab = window.open("", "_blank");
      try {
        const { url } = await api.openReport(month);
        if (tab) tab.location.href = url; else window.location.assign(url);
      } catch (e) { tab?.close(); throw e; }
    },
    onError: fail,
  });
  const csv = useMutation({ mutationFn: () => api.downloadReportCsv(month), onError: fail });

  return (
    <AdminLayout title="Monthly report">
      {locked ? (
        <div className="mx-auto grid max-w-md place-items-center gap-3 rounded-xl border bg-card p-10 text-center shadow-sm">
          <span className="material-symbols-outlined text-primary" style={{ fontSize: 36 }}>lock</span>
          <p className="text-sm text-on-surface-variant">{(report.error as Error).message}</p>
          <Link to="/admin/billing" className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">See plans</Link>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          <section className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <button onClick={() => setMonth(shift(month, -1))} className="min-h-10 rounded-full bg-surface-container px-4 text-sm font-semibold">Earlier</button>
              <h2 className="text-center text-base font-bold">{r?.label ?? month}</h2>
              <button onClick={() => setMonth(shift(month, 1))} disabled={month >= current} className="min-h-10 rounded-full bg-surface-container px-4 text-sm font-semibold disabled:opacity-40">Later</button>
            </div>

            {report.isLoading && <p className="mt-4 text-sm text-on-surface-variant">Loading…</p>}
            {s && (
              <>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <Item label="Sales, excluding VAT" value={formatMoney(s.sales)} />
                  <Item label="Cost of what you sold" value={formatMoney(s.costOfGoods)} />
                  <Item label="Spending" value={formatMoney(s.expenses)} />
                  <Item label="Estimated profit" value={formatMoney(s.profit)} strong />
                  <Item label="VAT collected" value={formatMoney(s.vatCollected)} />
                  <Item label="Invoices sent" value={String(s.invoiceCount)} />
                  <Item label="Customers owe you" value={formatMoney(s.owedToYou)} />
                  <Item label="You owe" value={formatMoney(s.youOwe)} />
                </dl>
                <p className="mt-3 text-xs text-on-surface-variant">The last two figures are as of today, not the end of the month.</p>
                {r.notes.slice(0, 1).map((n) => <p key={n} className="mt-1 text-xs text-on-surface-variant">{n}</p>)}
              </>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => print.mutate()} disabled={print.isPending || !r} className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50">
                {print.isPending ? "Opening…" : "Print or save as PDF"}
              </button>
              <button onClick={() => csv.mutate()} disabled={csv.isPending || !r} className="min-h-11 rounded-full bg-surface-container px-5 text-sm font-semibold disabled:opacity-50">
                {csv.isPending ? "Preparing…" : "Download spreadsheet"}
              </button>
            </div>
          </section>

          <AccountantLinks />
        </div>
      )}
    </AdminLayout>
  );
}

function Item({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-on-surface-variant">{label}</dt>
      <dd className={strong ? "text-lg font-bold" : "font-semibold"}>{value}</dd>
    </div>
  );
}

function AccountantLinks() {
  const qc = useQueryClient();
  const links = useQuery({ queryKey: ["accountant-links"], queryFn: api.getAccountantLinks, retry: false });
  const [label, setLabel] = useState("");
  const [days, setDays] = useState("90");
  const [fresh, setFresh] = useState<AccountantLink | null>(null);

  const add = useMutation({
    mutationFn: () => api.addAccountantLink({ label: label.trim(), days: days === "never" ? null : Number(days) }),
    onSuccess: (link) => { setFresh(link); setLabel(""); qc.invalidateQueries({ queryKey: ["accountant-links"] }); },
    onError: fail,
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api.revokeAccountantLink(id),
    onSuccess: (_d, id) => { if (fresh?.id === id) setFresh(null); qc.invalidateQueries({ queryKey: ["accountant-links"] }); toast.success("Link removed"); },
    onError: fail,
  });
  const copy = async (url: string) => {
    try { await navigator.clipboard.writeText(url); toast.success("Link copied"); } catch { toast.error("Could not copy. Select the link and copy it."); }
  };
  const items = links.data?.items ?? [];

  return (
    <section className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold">Accountant access</h2>
      <p className="mt-1 text-sm text-on-surface-variant">Give your accountant a link to read these reports. They can see your sales, spending and who owes you. They cannot change anything, and they do not need an account. Anyone with the link can open it, so remove it when it is no longer needed.</p>

      <form onSubmit={(e) => { e.preventDefault(); if (label.trim()) add.mutate(); }} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} placeholder="Who is it for? e.g. Mr Bello" aria-label="Who the link is for"
          className="min-h-11 rounded-lg border bg-background px-3 text-sm" />
        <select value={days} onChange={(e) => setDays(e.target.value)} aria-label="How long it works" className="min-h-11 rounded-lg border bg-background px-3 text-sm">
          <option value="30">Works for 30 days</option><option value="90">Works for 90 days</option><option value="365">Works for a year</option><option value="never">Until I remove it</option>
        </select>
        <button type="submit" disabled={!label.trim() || add.isPending} className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50">Create link</button>
      </form>

      {fresh?.url && (
        <div className="mt-4 rounded-lg border border-primary bg-primary/10 p-3 text-sm">
          <p className="font-semibold">Link for {fresh.label}</p>
          <p className="mt-1 text-xs text-on-surface-variant">Copy it now. It is shown only once. If you lose it, remove it and make a new one.</p>
          <input readOnly value={fresh.url} onFocus={(e) => e.currentTarget.select()} aria-label="Accountant link" className="mt-2 min-h-10 w-full rounded-md border bg-background px-2 text-xs" />
          <button onClick={() => copy(fresh.url!)} className="mt-2 min-h-10 rounded-full bg-ink px-4 text-sm font-semibold text-ink-foreground">Copy link</button>
        </div>
      )}

      <ul className="mt-4 divide-y">
        {items.map((l) => (
          <li key={l.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{l.label}</p>
              <p className="text-xs text-on-surface-variant">
                {l.revoked ? "Removed" : l.active ? (l.expiresAt ? `Works until ${when(l.expiresAt)}` : "Works until you remove it") : `Expired ${when(l.expiresAt)}`}
                {" · "}{l.views ? `Opened ${l.views} ${l.views === 1 ? "time" : "times"}, last ${when(l.lastViewedAt)}` : "Not opened yet"}
              </p>
            </div>
            {l.active && <button onClick={() => { if (confirm(`Remove the link for ${l.label}? It stops working right away.`)) revoke.mutate(l.id); }} disabled={revoke.isPending} className="min-h-10 shrink-0 rounded-full bg-surface-container px-4 text-sm font-semibold">Remove</button>}
          </li>
        ))}
        {links.isSuccess && items.length === 0 && <li className="py-3 text-sm text-on-surface-variant">No links yet.</li>}
      </ul>
    </section>
  );
}
