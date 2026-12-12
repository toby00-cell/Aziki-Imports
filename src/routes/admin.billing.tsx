import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, type Billing } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/billing")({ component: BillingPage });

const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString("en-NG")}`;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "");
const RANK = { FREE: 0, STARTER: 1, BUSINESS: 2 } as const;

function banner(b: Billing): { text: string; warn: boolean } | null {
  switch (b.status) {
    case "TRIALING": return { text: `Your free Business trial ends on ${day(b.endsAt)}. Pick a plan to keep everything.`, warn: false };
    case "TRIAL_ENDED": return { text: "Your trial has ended and you're on the Free plan. Nothing was deleted. Pick a plan to add more again.", warn: true };
    case "PAST_DUE": return { text: `We couldn't renew your plan. Pay again before it ends on ${day(b.endsAt)}.`, warn: true };
    case "GRACE": return { text: `We couldn't renew your plan. Pay by ${day(b.endsAt)} or you drop to the Free plan's limits. Nothing is deleted.`, warn: true };
    case "EXPIRED": return { text: "Your plan has ended and you're on the Free plan. Nothing was deleted. Pay to go back up.", warn: true };
    case "ACTIVE": return { text: `${b.planName} plan, paid until ${day(b.endsAt)}.`, warn: false };
    case "COMPLIMENTARY": return { text: "You have the Business plan free of charge.", warn: false };
    default: return null;
  }
}

function BillingPage() {
  const qc = useQueryClient();
  const { data: b, error } = useQuery({ queryKey: ["billing"], queryFn: api.getBilling });
  const [yearly, setYearly] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  // Back from Paystack: ask the server, which asks Paystack. The address alone proves nothing.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("reference");
    if (!ref) return;
    window.history.replaceState({}, "", "/admin/billing");
    api.confirmPayment(ref)
      .then(r => { qc.setQueryData(["billing"], r); r.paid ? toast.success("Payment received. Your plan is active.") : toast.message("We haven't had the payment confirmation yet. Refresh in a minute."); })
      .catch(e => toast.error((e as Error).message));
  }, [qc]);

  if (error) return <AdminLayout title="Plan & billing"><p className="text-sm text-destructive">{(error as Error).message}</p></AdminLayout>;
  if (!b) return <AdminLayout title="Plan & billing"><div className="skeleton h-40 w-full rounded-xl" /></AdminLayout>;
  const note = banner(b);

  async function pay(plan: "STARTER" | "BUSINESS") {
    setBusy(plan);
    try { window.location.assign((await api.startCheckout(plan, yearly ? "YEARLY" : "MONTHLY")).url); }
    catch (e) { toast.error((e as Error).message); setBusy(null); }
  }
  async function toggle(on: boolean) {
    try { qc.setQueryData(["billing"], await api.setAutoRenew(on)); } catch (e) { toast.error((e as Error).message); }
  }
  const paid = b.status === "ACTIVE" || b.status === "PAST_DUE" || b.status === "GRACE";

  return (
    <AdminLayout title="Plan & billing">
      <div className="max-w-3xl space-y-4">
        {note && <div className={`rounded-xl border p-3 text-sm ${note.warn ? "border-destructive/40 bg-destructive/5" : "bg-card"}`}>{note.text}</div>}

        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">What you're using</h2>
          {b.usage.map(u => {
            const pct = u.limit ? Math.min(100, Math.round((u.used / u.limit) * 100)) : 0;
            return (
              <div key={u.key}>
                <div className="flex justify-between text-sm"><span>{u.label}</span><span>{u.used}{u.limit ? ` of ${u.limit}` : " (no limit)"}</span></div>
                {u.limit ? <div className="mt-1 h-2 rounded-full bg-muted"><div className={`h-2 rounded-full ${pct >= 100 ? "bg-destructive" : "bg-accent"}`} style={{ width: `${pct}%` }} /></div> : null}
              </div>
            );
          })}
        </section>

        {b.status !== "COMPLIMENTARY" && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Plans</h2>
              <label className="flex items-center gap-2 text-sm"><span>Monthly</span><Switch checked={yearly} onCheckedChange={setYearly} /><span>Yearly (2 months free)</span></label>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {b.plans.map(p => {
                const current = p.id === b.plan;
                const lower = RANK[p.id] < RANK[b.plan] && paid;
                const lim = (n: number | null, what: string) => `${n ?? "Unlimited"} ${n === 1 ? what.replace(/s$/, "") : what}`;
                return (
                  <div key={p.id} className={`flex flex-col rounded-xl border bg-card p-4 shadow-sm ${current ? "ring-2 ring-accent" : ""}`}>
                    <h3 className="font-semibold">{p.name}</h3>
                    <p className="text-2xl font-bold">{p.id === "FREE" ? "₦0" : naira(yearly ? p.yearly : p.monthly)}<span className="text-sm font-normal text-muted-foreground">{p.id === "FREE" ? "" : yearly ? " / year" : " / month"}</span></p>
                    <ul className="mt-2 flex-1 space-y-1 text-sm">
                      <li>{lim(p.limits.warehouses, "locations")}</li>
                      <li>{lim(p.limits.users, "people")}</li>
                      <li>{lim(p.limits.products, "products")}</li>
                      <li>{p.allTemplates ? "All website templates" : "One website template"}</li>
                      <li>{p.badge ? "“Made with Thousnd Business” badge" : "No badge on your website"}</li>
                      <li>{p.requests ? "Staff requests and approval" : "No staff requests"}</li>
                      <li>{p.advanced ? "Alerts, reconciliation, reports" : "No unusual-withdrawal alerts or reconciliation"}</li>
                    </ul>
                    {p.id === "FREE" ? <p className="mt-3 text-sm text-muted-foreground">{current ? "Your plan" : "Where you land if a plan ends"}</p>
                      : <Button className="mt-3 h-11 bg-accent text-accent-foreground" disabled={!b.canPay || busy !== null || lower}
                          onClick={() => pay(p.id as "STARTER" | "BUSINESS")}>
                          {busy === p.id ? "Opening Paystack…" : lower ? "After your plan ends" : current && paid ? "Pay again to extend" : `Choose ${p.name}`}
                        </Button>}
                  </div>
                );
              })}
            </div>
            {!b.canPay && <p className="text-sm text-muted-foreground">Paying online isn't switched on yet.</p>}
            <p className="text-xs text-muted-foreground">Moving up starts the new plan today. Time left on the old one isn't carried over. Nothing you've added is ever deleted if a plan ends.</p>
          </section>
        )}

        {paid && (
          <section className="space-y-2 rounded-xl border bg-card p-4 shadow-sm">
            <h2 className="font-semibold">Renewal</h2>
            {b.card ? (
              <label className="flex items-center justify-between gap-3 text-sm">
                <span>Renew automatically with {b.card.brand ?? "your card"} ending {b.card.last4}<span className="block text-xs text-muted-foreground">We charge it a day before the plan ends. Turn off to stop.</span></span>
                <Switch checked={b.autoRenew} onCheckedChange={toggle} />
              </label>
            ) : <p className="text-sm text-muted-foreground">You paid without a card we can save, so this plan won't renew by itself. Pay again before {day(b.endsAt)}.</p>}
          </section>
        )}

        {b.payments.length > 0 && (
          <section className="rounded-xl border bg-card p-4 shadow-sm">
            <h2 className="mb-2 font-semibold">Payments</h2>
            <ul className="divide-y text-sm">
              {b.payments.map(p => (
                <li key={p.reference} className="flex justify-between py-2"><span>{day(p.paidAt)} · {p.plan.charAt(0) + p.plan.slice(1).toLowerCase()} {p.interval.toLowerCase()}</span><span>{naira(p.amount)}</span></li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </AdminLayout>
  );
}
