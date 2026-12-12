import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { VisitorMap } from "@/components/visitor-map";
import { api, type VisitorReport } from "@/services/api";

export const Route = createFileRoute("/admin/visitors")({ component: VisitorsPage });

const RANGES = [{ d: 7, label: "7 days" }, { d: 30, label: "30 days" }, { d: 90, label: "90 days" }] as const;
const SOURCE_HELP = "Share your link with ?utm_source=whatsapp (or facebook, instagram) on the end to see which post brings people.";

function countryName(code: string) {
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code; } catch { return code; }
}

function VisitorsPage() {
  const [days, setDays] = useState<7 | 30 | 90>(7);
  const [view, setView] = useState<"nigeria" | "world">("nigeria");
  const q = useQuery({ queryKey: ["visitors", days], queryFn: () => api.getVisitors(days), retry: false });
  const r = q.data;
  const locked = !!(q.error as { upgrade?: boolean } | null)?.upgrade;

  return (
    <AdminLayout title="Visitors">
      {locked ? (
        <div className="grid place-items-center gap-3 rounded-xl border bg-card p-10 text-center shadow-sm">
          <span className="material-symbols-outlined text-primary" style={{ fontSize: 36 }}>lock</span>
          <p className="max-w-sm text-sm text-on-surface-variant">{(q.error as Error).message}</p>
          <Link to="/admin/billing" className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">See plans</Link>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {RANGES.map(x => (
                <button key={x.d} onClick={() => setDays(x.d)} aria-pressed={days === x.d}
                  className={`min-h-10 rounded-full px-4 text-sm font-semibold ${days === x.d ? "bg-primary text-primary-foreground" : "bg-surface-container text-on-surface-variant"}`}>{x.label}</button>
              ))}
            </div>
            <div className="flex gap-2">
              {(["nigeria", "world"] as const).map(v => (
                <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
                  className={`min-h-10 rounded-full px-4 text-sm font-semibold ${view === v ? "bg-ink text-ink-foreground" : "bg-surface-container text-on-surface-variant"}`}>{v === "nigeria" ? "Nigeria" : "World"}</button>
              ))}
            </div>
          </div>

          {q.isLoading && <div className="skeleton h-72 w-full rounded-xl" />}
          {q.error && !locked && <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Could not load this. Please refresh.</div>}
          {r && <Body r={r} view={view} />}
        </div>
      )}
    </AdminLayout>
  );
}

function Body({ r, view }: { r: VisitorReport; view: "nigeria" | "world" }) {
  const max = Math.max(1, ...r.daily.map(d => d.visitors));
  const total = Math.max(1, r.visitors);
  const towns = r.places.filter(p => view === "world" || p.country === "NG");

  if (r.visitors === 0) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="font-semibold">No visits yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-on-surface-variant">Visits to your website show up here. Publish your website, then share the link on WhatsApp, Instagram or Facebook.</p>
        <Link to="/admin/website" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Open website settings</Link>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Visitors" value={r.visitors} note="A returning person counts once a day" />
        <Stat label="Pages viewed" value={r.views} />
      </div>

      <section className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Visitors each day</h2>
        <div className="mt-3 flex h-28 items-end gap-[2px]" role="img" aria-label="Bar chart of visitors per day">
          {r.daily.map(d => (
            <div key={d.day} className="flex h-full flex-1 items-end" title={`${d.day}: ${d.visitors}`}>
              <div className="w-full rounded-t-sm bg-primary" style={{ height: `${Math.max(d.visitors ? 4 : 1, (d.visitors / max) * 100)}%`, opacity: d.visitors ? 1 : 0.25 }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-on-surface-variant"><span>{r.daily[0]?.day}</span><span>Today</span></div>
      </section>

      <VisitorMap places={r.places} view={view} />
      {r.unknownPlace > 0 && <p className="text-xs text-on-surface-variant">{r.unknownPlace} {r.unknownPlace === 1 ? "visit" : "visits"} had no location. Phones on some networks hide it.</p>}

      <div className="grid gap-5 sm:grid-cols-2">
        <List title={view === "world" ? "Countries" : "Towns in Nigeria"} empty="No located visits yet."
          rows={view === "world" ? r.countries.map(c => ({ name: countryName(c.code), n: c.visitors })) : towns.map(t => ({ name: [t.city, t.region].filter(Boolean).join(", ") || "Nigeria", n: t.visitors }))} total={total} />
        <List title="Where they came from" empty="No data yet." rows={r.sources.map(s => ({ name: s.name, n: s.visitors }))} total={total} />
      </div>
      <p className="text-xs text-on-surface-variant">{SOURCE_HELP}</p>

      <section className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Devices</h2>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-surface-container">
          {r.devices.map(d => <div key={d.name} className={d.name === "MOBILE" ? "bg-primary" : "bg-ink"} style={{ width: `${(d.visitors / total) * 100}%` }} />)}
        </div>
        <div className="mt-2 flex gap-4 text-xs text-on-surface-variant">
          {r.devices.map(d => <span key={d.name}>{d.name === "MOBILE" ? "Phone" : "Computer"}: {Math.round((d.visitors / total) * 100)}%</span>)}
        </div>
      </section>
      <p className="text-xs text-on-surface-variant">Visits are counted without cookies and search bots are left out. Your own test visits count too. Records are kept for 90 days.</p>
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="figure-label">{label}</div>
      <div className="num-display text-2xl font-bold">{value.toLocaleString()}</div>
      {note && <div className="mt-1 text-xs text-on-surface-variant">{note}</div>}
    </div>
  );
}

function List({ title, rows, total, empty }: { title: string; rows: { name: string; n: number }[]; total: number; empty: string }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="rounded-xl border bg-card p-4 text-sm text-on-surface-variant">{empty}</p> : (
        <ul className="divide-y rounded-xl border bg-card">
          {rows.slice(0, 8).map((x, i) => (
            <li key={i} className="px-4 py-2.5 text-sm">
              <div className="flex justify-between gap-3"><span className="min-w-0 truncate">{x.name}</span><span className="num-display font-semibold">{x.n}</span></div>
              <div className="mt-1 h-1 rounded-full bg-surface-container"><div className="h-1 rounded-full bg-primary" style={{ width: `${(x.n / total) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
