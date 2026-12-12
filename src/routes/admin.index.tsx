import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Sparkline } from "@/components/sparkline";
import { api, getCurrentUser, nameOf, relTime, isManager } from "@/services/api";

export const Route = createFileRoute("/admin/")({ component: DashboardPage });

const naira = (kobo: number) => "₦" + (kobo / 100).toLocaleString(undefined, { maximumFractionDigits: 2 });

function greeting(name: string) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(new Date()));
  return `${h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}, ${name.split(" ")[0]}`;
}

function DashboardPage() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const isOwner = isManager(user);

  // Owner-only dashboard: staff are sent to their own workspace.
  useEffect(() => {
    if (user && !isManager(user)) navigate({ to: "/admin/my", replace: true });
  }, [user, navigate]);

  const { data: total = 0 } = useQuery({ queryKey: ["totalStock"], queryFn: api.totalStock });
  const { data: summaries = [] } = useQuery({ queryKey: ["warehouseSummary"], queryFn: api.warehouseSummary });
  const { data: recent = [] } = useQuery({ queryKey: ["recentTx"], queryFn: () => api.recentTransactions(8) });
  const { data: movement = [] } = useQuery({ queryKey: ["stockMovement14"], queryFn: () => api.stockMovementByDay(14) });
  const { data: notifs = [] } = useQuery({
    queryKey: ["notifs", user?.id],
    queryFn: () => (user ? api.notificationsFor(user) : Promise.resolve([])),
    enabled: !!user,
  });
  const { data: pendingReqs = [] } = useQuery({ queryKey: ["pendingReqs"], queryFn: api.listPendingWithdrawalRequests, enabled: isOwner });
  // Starter and up. On Free this answers "upgrade", and the stock summary below stands in.
  const { data: restock } = useQuery({ queryKey: ["restock", 7, 30], queryFn: () => api.getRestock(7, 30), retry: false, enabled: isOwner });
  const { data: expiring = [] } = useQuery({ queryKey: ["expiring"], queryFn: () => api.expiringProducts(60), retry: false });
  const { data: day } = useQuery({ queryKey: ["monitor", "summary"], queryFn: () => api.daySummary(), enabled: isOwner, retry: false });

  const lowStock = notifs.filter(n => n.type === "LOW_STOCK" && !n.read).length;
  const worthALook = notifs.filter(n => (n.type === "WATCH" || n.type === "UNUSUAL") && !n.read);

  return (
    <AdminLayout title="Dashboard">
      {user && <p className="mb-3 text-sm text-on-surface-variant">{greeting(user.name)}</p>}

      {/* The one figure that matters: what the business did today */}
      <section className="overflow-hidden rounded-xl bg-ink text-ink-foreground shadow-card">
        <div className="hazard" />
        {day ? (
          <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="text-sm text-ink-foreground/70">Sold today</div>
              <div className="num-display mt-1 text-[40px] font-bold leading-none sm:text-5xl">{naira(day.salesTotal)}</div>
              <div className="mt-2 text-sm text-ink-foreground/70">{day.sales} {day.sales === 1 ? "sale" : "sales"}{day.orders ? ` and ${day.orders} online ${day.orders === 1 ? "order" : "orders"}` : ""}</div>
            </div>
            <dl className="grid grid-cols-3 gap-5 text-sm">
              <div><dt className="text-ink-foreground/60">Received</dt><dd className="num-display mt-0.5 text-lg font-semibold">{naira(day.cashIn)}</dd></div>
              <div><dt className="text-ink-foreground/60">Owed to you</dt><dd className="num-display mt-0.5 text-lg font-semibold">{naira(day.owed)}</dd></div>
              <div><dt className="text-ink-foreground/60">Overdue</dt><dd className={`num-display mt-0.5 text-lg font-semibold ${day.overdue ? "text-primary" : ""}`}>{naira(day.overdue)}</dd></div>
            </dl>
          </div>
        ) : (
          <div className="flex items-end justify-between gap-6 p-5 sm:p-6">
            <div>
              <div className="text-sm text-ink-foreground/70">In stock</div>
              <div className="num-display mt-1 text-[40px] font-bold leading-none sm:text-5xl">{total.toLocaleString()}</div>
              <div className="mt-2 text-sm text-ink-foreground/70">units across {summaries.length} {summaries.length === 1 ? "location" : "locations"}</div>
            </div>
            {movement.length > 1 && <Sparkline data={movement.map(m => m.in + m.out)} width={140} height={44} className="hidden text-primary sm:block" />}
          </div>
        )}
      </section>

      {/* What needs you */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Need to="/admin/alerts" icon="inventory" count={lowStock} one="item is running low" many="items are running low" none="Nothing running low" />
        {restock && restock.summary.urgentCount > 0 && <Need to="/admin/restock" icon="shopping_cart_checkout" count={restock.summary.urgentCount} one="item to order now" many="items to order now" none="" />}
        {expiring.length > 0 && <Need to="/admin/products" icon="event_busy" count={expiring.length} one="item expires within 60 days" many="items expire within 60 days" none="" />}
        {isOwner && <Need to="/admin/requests" icon="inbox" count={pendingReqs.length} one="request waiting for you" many="requests waiting for you" none="No requests waiting" />}
        {isOwner && <Need to="/admin/activity" icon="visibility" count={day?.flagged ?? worthALook.length} one="thing worth a look" many="things worth a look" none="Nothing unusual today" />}
      </div>

      {/* Locations */}
      <div className="mb-3 mt-9 flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Locations</h2>
        <Link to="/admin/warehouses" className="text-sm font-semibold text-on-primary-container hover:underline">See all</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {summaries.map(s => (
          <Link key={s.warehouse.id} to="/admin/warehouses/$id" params={{ id: s.warehouse.id }} className="glass-card rounded-xl p-5 transition hover:border-outline">
            <div className="truncate font-semibold">{s.warehouse.name}</div>
            <div className="truncate text-sm text-on-surface-variant">{s.warehouse.location}</div>
            <div className="mt-4 flex gap-8">
              <div><div className="figure-label">Products</div><div className="num-display text-xl font-bold">{s.productCount}</div></div>
              <div><div className="figure-label">Units</div><div className="num-display text-xl font-bold">{s.totalUnits.toLocaleString()}</div></div>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-9 grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="glass-card rounded-xl">
          <div className="flex items-baseline justify-between border-b px-5 py-4">
            <h2 className="text-base font-semibold">Recent stock movement</h2>
            <Link to="/admin/transactions" className="text-sm font-semibold text-on-primary-container hover:underline">See all</Link>
          </div>
          <ul className="divide-y">
            {recent.map(t => (
              <li key={t.id} className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-start gap-3 px-5 py-3.5 text-sm">
                <span className={`material-symbols-outlined mt-0.5 ${t.direction === "IN" ? "text-success" : "text-on-surface-variant"}`} style={{ fontSize: 20 }}>{t.direction === "IN" ? "south_west" : "north_east"}</span>
                <div className="min-w-0">
                  <div className="truncate font-medium">{t.direction === "IN" ? "+" : "−"}{t.quantity.toLocaleString()} {nameOf.product(t.productId)}</div>
                  <div className="truncate text-xs text-on-surface-variant">{nameOf.warehouse(t.warehouseId)} · {t.reason} · {nameOf.user(t.recordedBy)}</div>
                </div>
                <div className="shrink-0 text-xs text-on-surface-variant">{relTime(t.date)}</div>
              </li>
            ))}
            {recent.length === 0 && <li className="p-6 text-sm text-on-surface-variant">Nothing recorded yet. Record an import or a sale and it shows up here.</li>}
          </ul>
        </section>

        <section className="glass-card rounded-xl">
          <div className="border-b px-5 py-4"><h2 className="text-base font-semibold">Needs attention</h2></div>
          <ul className="divide-y">
            {notifs.filter(n => !n.read).slice(0, 6).map(n => (
              <li key={n.id} className="flex items-start gap-3 px-5 py-3.5 text-sm">
                <span className={`material-symbols-outlined mt-0.5 ${n.type === "LOW_STOCK" || n.type === "WATCH" ? "text-destructive" : "text-on-surface-variant"}`} style={{ fontSize: 20 }}>
                  {n.type === "LOW_STOCK" ? "inventory" : n.type === "WATCH" ? "visibility" : n.type === "SUMMARY" ? "summarize" : "info"}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{n.message}</div>
                  <div className="text-xs text-on-surface-variant">{relTime(n.timestamp)}</div>
                </div>
              </li>
            ))}
            {notifs.filter(n => !n.read).length === 0 && <li className="p-5 text-sm text-on-surface-variant">All clear.</li>}
          </ul>
        </section>
      </div>
    </AdminLayout>
  );
}

function Need({ to, icon, count, one, many, none }: { to: string; icon: string; count: number; one: string; many: string; none: string }) {
  const active = count > 0;
  return (
    <Link to={to as "/admin"} className={`glass-card flex items-center gap-3 rounded-xl p-4 transition hover:border-outline ${active ? "" : "opacity-80"}`}>
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${active ? "bg-primary/25 text-on-primary-container" : "bg-surface-container text-on-surface-variant"}`}>
        <span className="material-symbols-outlined">{icon}</span>
      </span>
      <div className="min-w-0">
        {active ? (
          <div className="text-sm"><span className="num-display text-xl font-bold">{count}</span> {count === 1 ? one : many}</div>
        ) : <div className="text-sm text-on-surface-variant">{none}</div>}
      </div>
    </Link>
  );
}
