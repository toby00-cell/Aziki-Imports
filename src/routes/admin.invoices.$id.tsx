import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatDate, formatMoney, type Invoice } from "@/services/api";
import { STATE_LABEL } from "@/lib/invoice-label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fromKobo, toKobo } from "@/lib/naira";
import { showError } from "@/lib/errors";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/invoices/$id")({ component: InvoicePage });

const METHOD = { CASH: "Cash", TRANSFER: "Transfer", POS: "POS", ONLINE: "Online", OTHER: "Other" } as Record<string, string>;

function InvoicePage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const nav = useNavigate();
  const { data: inv, error } = useQuery({ queryKey: ["invoice", id], queryFn: () => api.getInvoice(id) });
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  if (error) return <AdminLayout title="Invoice"><p className="text-sm text-destructive">{(error as Error).message}</p></AdminLayout>;
  if (!inv) return <AdminLayout title="Invoice"><div className="skeleton h-48 w-full rounded-xl" /></AdminLayout>;

  const put = (i: Invoice) => { qc.setQueryData(["invoice", id], i); qc.invalidateQueries({ queryKey: ["invoices"] }); qc.invalidateQueries({ queryKey: ["customers"] }); qc.invalidateQueries({ queryKey: ["products"] }); };
  async function run(work: () => Promise<Invoice | { ok: boolean }>, ok?: string) {
    setBusy(true);
    try { const r = await work(); if ("id" in r) put(r); if (ok) toast.success(ok); return true; }
    catch (e) { showError(e); return false; }
    finally { setBusy(false); }
  }
  const lead = STATE_LABEL[inv.state];
  const link = inv.url ?? "";
  const message = `Hello ${inv.customerName}, here is invoice ${inv.number} for ${formatMoney(inv.total)}${inv.balance < inv.total ? ` (${formatMoney(inv.balance)} still owed)` : ""}: ${link}`;
  const phone = (inv.customerPhone ?? "").replace(/\D/g, "").replace(/^0/, "234");

  async function record() {
    const kobo = toKobo(amount || fromKobo(inv!.balance));
    if (kobo == null || kobo < 1) { toast.error("Enter the amount received"); return; }
    if (await run(() => api.payInvoice(id, { amount: kobo, method }), "Payment recorded")) setAmount("");
  }

  return (
    <AdminLayout title={inv.number ?? "Draft invoice"}>
      <div className="max-w-2xl space-y-4">
        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2"><span className="text-lg font-bold">{inv.number ?? "Draft"}</span><span className={lead.cls}>{lead.text}</span></div>
            <div className="text-right text-xs text-muted-foreground">{formatDate(inv.sentAt ?? inv.createdAt)}{inv.dueDate && inv.status === "SENT" ? ` · due ${inv.dueDate}` : ""}</div>
          </div>
          <div className="text-sm"><div className="font-semibold">{inv.customerName}</div>
            <div className="text-muted-foreground">{[inv.customerPhone, inv.customerEmail, inv.customerAddress].filter(Boolean).join(" · ")}</div></div>
          <div className="divide-y text-sm">
            {inv.items?.map(i => <div key={i.id} className="flex justify-between gap-3 py-2"><span>{i.quantity} × {i.description}</span><span>{formatMoney(i.total ?? 0)}</span></div>)}
          </div>
          <div className="space-y-1 border-t pt-2 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(inv.subtotal)}</span></div>
            {inv.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>-{formatMoney(inv.discount)}</span></div>}
            {inv.vatRateBp > 0 && <div className="flex justify-between"><span>VAT ({inv.vatRateBp / 100}%)</span><span>{formatMoney(inv.vatAmount)}</span></div>}
            <div className="flex justify-between font-bold"><span>Total</span><span>{formatMoney(inv.total)}</span></div>
            {inv.status === "SENT" && <div className="flex justify-between text-base font-bold"><span>Balance</span><span>{formatMoney(inv.balance)}</span></div>}
          </div>
          {inv.stockOut && <div className="text-xs text-muted-foreground">Stock was {inv.status === "DRAFT" ? "set to come off when sent" : inv.status === "VOID" ? "put back when voided" : "taken off when sent"}.</div>}
          {inv.voidReason && <div className="rounded-lg bg-destructive/5 p-3 text-sm text-destructive">Voided: {inv.voidReason}</div>}
        </section>

        {inv.status === "DRAFT" && (
          <section className="grid gap-2 sm:grid-cols-3">
            <Button className="h-12" disabled={busy} onClick={() => run(() => api.sendInvoice(id), "Invoice sent")}>Send invoice</Button>
            <Link to="/admin/invoices/new" search={{ mode: "invoice", edit: id }} className="inline-flex h-12 items-center justify-center rounded-md border text-sm font-semibold">Edit</Link>
            <Button variant="outline" className="h-12 text-destructive" disabled={busy}
              onClick={async () => { if (confirm("Delete this draft?") && await run(() => api.deleteInvoice(id))) nav({ to: "/admin/invoices" }); }}>Delete</Button>
          </section>
        )}

        {inv.status !== "DRAFT" && (
          <section className="space-y-2 rounded-xl border bg-card p-4 shadow-sm">
            <h2 className="font-semibold">Share</h2>
            <div className="break-all rounded-lg bg-muted p-2 text-xs">{link}</div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="outline" className="h-11" onClick={() => { navigator.clipboard?.writeText(link); toast.success("Link copied"); }}>Copy link</Button>
              <a className="inline-flex h-11 items-center justify-center rounded-md border text-sm font-semibold" href={link} target="_blank" rel="noopener noreferrer">Open, print or save as PDF</a>
              <a className="inline-flex h-11 items-center justify-center rounded-md border text-sm font-semibold" target="_blank" rel="noopener noreferrer"
                href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`}>Send on WhatsApp</a>
              <Button variant="outline" className="h-11" disabled={busy || !inv.customerEmail || inv.status !== "SENT"} onClick={() => run(() => api.emailInvoice(id), "Email sent")}>
                {inv.customerEmail ? "Email it" : "No email on file"}</Button>
            </div>
          </section>
        )}

        {inv.status === "SENT" && inv.balance > 0 && (
          <section className="space-y-2 rounded-xl border bg-card p-4 shadow-sm">
            <h2 className="font-semibold">Record a payment</h2>
            <div className="grid grid-cols-[2fr_1.4fr] gap-2">
              <Input className="h-11" inputMode="decimal" placeholder={`Amount (${fromKobo(inv.balance)})`} value={amount} onChange={e => setAmount(e.target.value)} />
              <select className="h-11 rounded-md border bg-background px-3 text-sm" value={method} onChange={e => setMethod(e.target.value)}>
                <option value="CASH">Cash</option><option value="TRANSFER">Transfer</option><option value="POS">POS</option><option value="OTHER">Other</option>
              </select>
            </div>
            <Button className="h-11 w-full" disabled={busy} onClick={record}>Record payment</Button>
            <p className="text-xs text-muted-foreground">Customers can also pay online from the link, if you have set up your payout account under Payments & delivery.</p>
          </section>
        )}

        {!!inv.payments?.filter(p => p.status !== "REMOVED").length && (
          <section className="rounded-xl border bg-card p-4 shadow-sm">
            <h2 className="mb-2 font-semibold">Payments</h2>
            <ul className="divide-y text-sm">
              {inv.payments!.filter(p => p.status === "PAID").map(p => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <span>{p.paidOn} · {METHOD[p.method] ?? p.method}</span>
                  <span className="flex items-center gap-3">{formatMoney(p.amount)}
                    {inv.status === "SENT" && p.method !== "ONLINE" && (
                      <button className="text-xs text-destructive underline" disabled={busy}
                        onClick={() => confirm("Remove this payment? Use this only for a mistake.") && run(() => api.removeInvoicePayment(id, p.id), "Payment removed")}>Remove</button>)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {inv.status === "SENT" && (
          <section className="rounded-xl border bg-card p-4 shadow-sm">
            {!voiding ? <Button variant="outline" className="h-11 w-full text-destructive" onClick={() => setVoiding(true)}>Void this invoice</Button> : (
              <div className="space-y-2">
                <p className="text-sm">Voiding cancels the invoice{inv.stockOut ? " and puts its stock back" : ""}. {inv.paid > 0 ? "Money already received will need refunding." : ""}</p>
                <Input className="h-11" placeholder="Why? (required)" value={reason} onChange={e => setReason(e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="h-11" onClick={() => setVoiding(false)}>Keep it</Button>
                  <Button className="h-11 bg-destructive text-destructive-foreground" disabled={busy || !reason.trim()}
                    onClick={async () => { if (await run(() => api.voidInvoice(id, reason.trim()), "Invoice voided")) setVoiding(false); }}>Void</Button>
                </div>
              </div>)}
          </section>
        )}
      </div>
    </AdminLayout>
  );
}
