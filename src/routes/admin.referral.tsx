import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin-layout";
import { api, relTime } from "@/services/api";

export const Route = createFileRoute("/admin/referral")({ component: ReferralPage });

const STATUS = { JOINED: "Signed up", PAID: "Paid, you both got days", VOID: "Not counted" } as const;

function ReferralPage() {
  const q = useQuery({ queryKey: ["referral"], queryFn: api.getReferral });
  const r = q.data;

  async function copy() {
    if (!r) return;
    try { await navigator.clipboard.writeText(r.link); toast.success("Link copied"); } catch { toast.error("Could not copy. Select the link and copy it."); }
  }
  const message = r ? `I run my stock, sales and online store on Thousnd Business. Sign up with my link and we both get ${r.days} extra days when you pay for a plan: ${r.link}` : "";

  return (
    <AdminLayout title="Refer and earn">
      {q.isLoading && <div className="skeleton h-40 w-full rounded-xl" />}
      {q.error && <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Could not load this. Please refresh.</div>}
      {r && (
        <div className="mx-auto max-w-2xl space-y-5">
          <section className="overflow-hidden rounded-xl bg-ink text-ink-foreground shadow-card">
            <div className="hazard" />
            <div className="p-5 sm:p-6">
              <p className="max-w-md text-lg font-semibold leading-snug">Give a business {r.days} days. Get {r.days} days.</p>
              <p className="mt-1 max-w-md text-sm text-ink-foreground/70">When a business you refer pays for a plan, both of you get {r.days} days added. Sign-ups alone earn nothing.</p>
              <div className="mt-5 flex items-center gap-2 rounded-lg bg-white/10 p-3">
                <code className="min-w-0 flex-1 truncate text-sm">{r.link}</code>
                <button onClick={copy} className="min-h-10 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Copy</button>
              </div>
              <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border border-white/30 px-5 text-sm font-semibold">Share on WhatsApp</a>
            </div>
          </section>

          <div className="grid grid-cols-3 gap-3">
            <Stat label="Signed up" value={r.joined} />
            <Stat label="Paid" value={r.rewarded} />
            <Stat label="Days earned" value={r.daysEarned} />
          </div>

          <section>
            <h2 className="mb-2 text-sm font-semibold">Who joined</h2>
            {r.people.length === 0 ? (
              <p className="rounded-xl border bg-card p-5 text-sm text-on-surface-variant">No one yet. Send your link to a shop owner or wholesaler you know.</p>
            ) : (
              <ul className="divide-y rounded-xl border bg-card">
                {r.people.map((p, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div><div className="font-medium">{p.name}</div><div className="text-xs text-on-surface-variant">{relTime(p.at)}</div></div>
                    <span className={`chip ${p.status === "PAID" ? "chip-primary" : "chip-neutral"}`}>{STATUS[p.status]}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-on-surface-variant">Names are shortened for privacy. You can earn up to 12 rewards a year.</p>
          </section>
        </div>
      )}
    </AdminLayout>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="figure-label">{label}</div>
      <div className="num-display text-2xl font-bold">{value}</div>
    </div>
  );
}
