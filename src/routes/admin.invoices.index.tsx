import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatDate, formatMoney } from "@/services/api";
import { STATE_LABEL } from "@/lib/invoice-label";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin/invoices/")({ component: InvoicesPage });

const FILTERS = [
  { key: "", label: "All" }, { key: "UNPAID", label: "Unpaid" }, { key: "PART_PAID", label: "Part paid" },
  { key: "OVERDUE", label: "Overdue" }, { key: "PAID", label: "Paid" }, { key: "DRAFT", label: "Drafts" }, { key: "VOID", label: "Void" },
];

function InvoicesPage() {
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const { data, isLoading, error } = useQuery({ queryKey: ["invoices", filter, q], queryFn: () => api.listInvoices(filter, q.trim()) });
  const s = data?.summary;

  return (
    <AdminLayout title="Invoices">
      <div className="mb-4 flex flex-wrap gap-2">
        <Link to="/admin/invoices/new" search={{ mode: "sale", edit: undefined }} className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">New sale</Link>
        <Link to="/admin/invoices/new" search={{ mode: "invoice", edit: undefined }} className="inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold">New invoice</Link>
        <Link to="/admin/customers" className="inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold">Customers</Link>
        <Link to="/admin/invoice-settings" className="inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold">Invoice settings</Link>
      </div>

      {s && (
        <div className="mb-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl border bg-card p-3 shadow-sm"><div className="text-xs text-muted-foreground">Owed to you</div><div className="font-bold">{formatMoney(s.owed)}</div></div>
          <div className="rounded-xl border bg-card p-3 shadow-sm"><div className="text-xs text-muted-foreground">Overdue{s.overdueCount ? ` (${s.overdueCount})` : ""}</div><div className={`font-bold ${s.overdue ? "text-destructive" : ""}`}>{formatMoney(s.overdue)}</div></div>
          <div className="rounded-xl border bg-card p-3 shadow-sm"><div className="text-xs text-muted-foreground">Paid this month</div><div className="font-bold">{formatMoney(s.paidThisMonth)}</div></div>
        </div>
      )}

      <Input className="mb-3 h-11" placeholder="Search by number or customer" value={q} onChange={e => setQ(e.target.value)} />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${filter === f.key ? "bg-primary text-primary-foreground" : "bg-surface-container text-on-surface-variant"}`}>{f.label}</button>
        ))}
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Could not load invoices. Please refresh.</div>
      ) : isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-20 w-full rounded-xl" />)}</div>
      ) : data!.invoices.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-xl border bg-card p-12 text-center shadow-sm">
          <div className="empty-halo"><span className="material-symbols-outlined" style={{ fontSize: 36 }}>request_quote</span></div>
          <p className="text-base font-semibold">Nothing here yet</p>
          <p className="max-w-xs text-sm text-on-surface-variant">Record a sale at the counter, or write an invoice for a customer who pays later.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data!.invoices.map(i => (
            <Link key={i.id} to="/admin/invoices/$id" params={{ id: i.id }} className="block rounded-xl border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{i.number ?? "Draft"}</span>
                    <span className={STATE_LABEL[i.state].cls}>{STATE_LABEL[i.state].text}</span>
                  </div>
                  <div className="mt-1 truncate text-sm">{i.customerName}</div>
                  <div className="text-xs text-muted-foreground">{formatDate(i.sentAt ?? i.createdAt)}{i.dueDate && i.status === "SENT" ? ` · due ${i.dueDate}` : ""}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">{formatMoney(i.total)}</div>
                  {i.status === "SENT" && i.balance > 0 && i.paid > 0 && <div className="text-xs text-muted-foreground">{formatMoney(i.balance)} left</div>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
