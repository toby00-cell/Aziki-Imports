import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Sparkline } from "@/components/sparkline";
import { api, formatMoney, getCurrentUser, nameOf, relTime } from "@/services/api";


export const Route = createFileRoute("/admin/")({ component: DashboardPage });

function DashboardPage() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const isOwner = user?.role === "OWNER_ADMIN";

  // Owner-only dashboard: staff are sent to their own workspace.
  useEffect(() => {
    if (user && user.role !== "OWNER_ADMIN") navigate({ to: "/admin/my", replace: true });
  }, [user, navigate]);
  const { data: total = 0, isLoading: loadingTotal } = useQuery({ queryKey: ["totalStock"], queryFn: api.totalStock });
  const { data: summaries = [] } = useQuery({ queryKey: ["warehouseSummary"], queryFn: api.warehouseSummary });
  const { data: recent = [] } = useQuery({ queryKey: ["recentTx"], queryFn: () => api.recentTransactions(10) });
  const { data: movement = [] } = useQuery({ queryKey: ["stockMovement14"], queryFn: () => api.stockMovementByDay(14) });

  const { data: notifs = [] } = useQuery({
    queryKey: ["notifs", user?.id],
    queryFn: () => user ? api.notificationsFor(user) : Promise.resolve([]),
    enabled: !!user,
  });
  const { data: pendingReqs = [] } = useQuery({
    queryKey: ["pendingReqs"],
    queryFn: api.listPendingWithdrawalRequests,
    enabled: isOwner,
  });

  const totalValue = summaries.reduce((s, w) => s + w.totalUnits * 1000, 0); // rough mock

  const critical = notifs.filter(n => n.type === "LOW_STOCK").length;


  return (
    <AdminLayout title="Dashboard">
      {isOwner && pendingReqs.length > 0 && (
        <Link
          to="/admin/requests"
          className="mb-5 flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 shadow-sm hover:bg-amber-500/15"
        >
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-amber-500/20 text-amber-700">
            <span className="material-symbols-outlined">inbox</span>
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">
              {pendingReqs.length} withdrawal request{pendingReqs.length === 1 ? "" : "s"} awaiting approval
            </div>
            <div className="text-xs text-amber-800/80">Tap to review and approve or reject.</div>
          </div>
          <span className="material-symbols-outlined">chevron_right</span>
        </Link>
      )}

      {/* Hero KPI cards */}
      <div className={`grid gap-5 ${isOwner ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
        <HeroKpi
          label="TOTAL ITEMS"
          value={loadingTotal ? "…" : total.toLocaleString()}
          trend={{ dir: "up", text: "+12% vs last month" }}
          icon="inventory_2"
          spark={movement.map(m => m.in + m.out)}
        />
        {isOwner && <HeroKpi
          label="TOTAL VALUE"
          value={formatMoney(totalValue)}
          trend={{ dir: "up", text: "Updated just now" }}
          icon="payments"
          tone="gold"
          spark={movement.map(m => m.in)}
        />}
        <HeroKpi
          label={isOwner ? "PENDING REQUESTS" : "STOCK ALERTS"}
          value={String(isOwner ? pendingReqs.length : critical)}
          trend={{ dir: (isOwner ? pendingReqs.length : critical) > 0 ? "down" : "up", text: isOwner ? "Staff withdrawal requests" : `${critical} items critically low` }}
          icon={isOwner ? "inbox" : "warning"}
          tone={!isOwner && critical > 0 ? "danger" : undefined}
        />
      </div>



      {/* Warehouses grid */}
      <h2 className="mt-10 mb-3 text-[12px] font-semibold uppercase tracking-wider text-on-surface-variant">Warehouses</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summaries.map(s => (
          <Link key={s.warehouse.id} to="/admin/warehouses/$id" params={{ id: s.warehouse.id }} className="glass-card rounded-xl p-6 shadow-sm transition hover:shadow-md">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/20 text-on-primary-container">
                <span className="material-symbols-outlined">warehouse</span>
              </div>
              <div className="min-w-0">
                <div className="truncate font-semibold text-foreground">{s.warehouse.name}</div>
                <div className="truncate text-xs text-on-surface-variant">{s.warehouse.location}</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div><div className="text-[11px] uppercase tracking-wider text-on-surface-variant">Products</div><div className="mt-0.5 text-xl font-bold text-foreground tabular">{s.productCount}</div></div>
              <div><div className="text-[11px] uppercase tracking-wider text-on-surface-variant">Units</div><div className="mt-0.5 text-xl font-bold text-foreground tabular">{s.totalUnits.toLocaleString()}</div></div>
            </div>
          </Link>
        ))}
      </div>

      {/* Activity + Orders */}
      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="glass-card rounded-xl">
          <div className="flex items-center justify-between border-b border-outline-variant/60 px-6 py-4">
            <h2 className="text-base font-semibold text-foreground">Recent Activity</h2>
            <Link to="/admin/transactions" className="text-xs font-semibold text-accent hover:underline">View All</Link>
          </div>
          <ul className="divide-y divide-outline-variant/60">
            {recent.map(t => (
              <li key={t.id} className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-start gap-3 px-6 py-4 text-sm">
                <div className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full ${t.direction === "IN" ? "bg-primary/20 text-on-primary-container" : "bg-accent/10 text-accent"}`}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{t.direction === "IN" ? "south_west" : "north_east"}</span>
                </div>
                <div className="min-w-0">
                  <div className="truncate font-medium text-foreground">
                    {t.direction === "IN" ? "+" : "−"}{t.quantity.toLocaleString()} {nameOf.product(t.productId)}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-on-surface-variant">
                    {nameOf.warehouse(t.warehouseId)} · {t.reason} · by {nameOf.user(t.recordedBy)}
                  </div>
                </div>
                <div className="shrink-0 text-xs text-on-surface-variant">{relTime(t.date)}</div>
              </li>
            ))}
            {recent.length === 0 && <li className="p-6 text-sm text-on-surface-variant">No activity yet.</li>}
          </ul>
        </div>

        <div className="glass-card rounded-xl">
          <div className="border-b border-outline-variant/60 px-6 py-4">
            <h2 className="text-base font-semibold text-foreground">Urgent Alerts</h2>
          </div>
          <ul className="space-y-3 p-4">
            {notifs.slice(0, 5).map(n => (
              <li key={n.id} className="flex items-start gap-3 rounded-lg bg-surface-container-lowest p-3 text-sm shadow-sm">
                <span className={`material-symbols-outlined mt-0.5 ${n.type === "LOW_STOCK" ? "text-destructive" : "text-accent"}`} style={{ fontSize: 20 }}>
                  {n.type === "LOW_STOCK" ? "priority_high" : "info"}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-foreground">{n.message}</div>
                  <div className="text-xs text-on-surface-variant">{relTime(n.timestamp)}</div>
                </div>
              </li>
            ))}
            {notifs.length === 0 && <li className="p-4 text-sm text-on-surface-variant">No alerts.</li>}
          </ul>
        </div>
      </div>
    </AdminLayout>
  );
}

function HeroKpi({ label, value, trend, icon, tone, spark }: {
  label: string;
  value: string;
  trend: { dir: "up" | "down"; text: string };
  icon: string;
  tone?: "danger" | "gold";
  spark?: number[];
}) {
  const isDanger = tone === "danger";
  const isGold = tone === "gold";
  const trendClass = isGold
    ? "text-primary-foreground/70"
    : trend.dir === "up"
      ? "text-success"
      : isDanger ? "text-destructive" : "text-on-surface-variant";
  return (
    <div className={`relative overflow-hidden rounded-2xl p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${isGold ? "bg-primary text-primary-foreground" : "glass-card"} ${isDanger ? "border-l-4 border-l-destructive" : ""}`}>
      <div className="flex items-start justify-between">
        <span className={`text-[11px] font-semibold uppercase tracking-wider ${isGold ? "text-primary-foreground/70" : "text-on-surface-variant"}`}>{label}</span>
        <div className={`grid h-9 w-9 place-items-center rounded-lg ${isDanger ? "bg-destructive/10 text-destructive" : isGold ? "bg-primary-foreground/10 text-primary-foreground" : "bg-primary/20 text-on-primary-container"}`}>
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{icon}</span>
        </div>
      </div>
      <div className={`mt-3 hero-num ${isDanger ? "!text-destructive" : ""} ${isGold ? "!text-primary-foreground" : ""}`}>{value}</div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className={`flex items-center gap-1 text-xs font-semibold ${trendClass}`}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
            {trend.dir === "up" ? "trending_up" : "trending_down"}
          </span>
          <span>{trend.text}</span>
        </div>
        {spark && spark.length > 1 && (
          <Sparkline
            data={spark}
            className={isDanger ? "text-destructive" : isGold ? "text-primary-foreground" : "text-foreground"}
            fill="currentColor"
            stroke="currentColor"
          />
        )}
      </div>
    </div>
  );
}

