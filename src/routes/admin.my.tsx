import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, getCurrentUser, nameOf, relTime } from "@/services/api";

export const Route = createFileRoute("/admin/my")({ component: StaffDashboard });

function StaffDashboard() {
  const navigate = useNavigate();
  const user = getCurrentUser();

  useEffect(() => {
    if (user && user.role === "OWNER_ADMIN") navigate({ to: "/admin", replace: true });
  }, [user, navigate]);

  const { data: summaries = [] } = useQuery({ queryKey: ["warehouseSummary"], queryFn: api.warehouseSummary });
  const { data: myReqs = [] } = useQuery({
    queryKey: ["myReqs", user?.id],
    queryFn: () => (user ? api.listMyWithdrawalRequests(user.id) : Promise.resolve([])),
    enabled: !!user,
  });
  const { data: notifs = [] } = useQuery({
    queryKey: ["notifs", user?.id],
    queryFn: () => (user ? api.notificationsFor(user) : Promise.resolve([])),
    enabled: !!user,
  });

  const mine = summaries.filter(s => user?.warehouseIds.includes(s.warehouse.id));
  const pending = myReqs.filter(r => r.status === "PENDING").length;
  const units = mine.reduce((s, w) => s + w.totalUnits, 0);

  return (
    <AdminLayout title="My workspace">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="MY WAREHOUSES" value={String(mine.length)} icon="warehouse" />
        <StatCard label="UNITS I OVERSEE" value={units.toLocaleString()} icon="inventory_2" />
        <StatCard label="PENDING REQUESTS" value={String(pending)} icon="hourglass_top" />
      </div>

      <Link
        to="/admin/requests/new"
        className="mt-5 flex items-center gap-3 rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm transition hover:opacity-95"
      >
        <span className="material-symbols-outlined">send</span>
        <div className="min-w-0 flex-1">
          <div className="font-bold">Submit a withdrawal request</div>
          <div className="text-xs opacity-80">Attach a receipt photo — the owner approves it.</div>
        </div>
        <span className="material-symbols-outlined">chevron_right</span>
      </Link>

      <h2 className="mt-8 mb-3 text-[12px] font-semibold uppercase tracking-wider text-on-surface-variant">
        My assigned warehouses
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mine.map(s => (
          <Link
            key={s.warehouse.id}
            to="/admin/warehouses/$id"
            params={{ id: s.warehouse.id }}
            className="glass-card rounded-xl p-6 shadow-sm transition hover:shadow-md"
          >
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
              <div>
                <div className="text-[11px] uppercase tracking-wider text-on-surface-variant">Products</div>
                <div className="mt-0.5 text-xl font-bold tabular text-foreground">{s.productCount}</div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-on-surface-variant">Units</div>
                <div className="mt-0.5 text-xl font-bold tabular text-foreground">{s.totalUnits.toLocaleString()}</div>
              </div>
            </div>
          </Link>
        ))}
        {mine.length === 0 && (
          <div className="glass-card grid place-items-center gap-2 rounded-xl p-10 text-center sm:col-span-2 lg:col-span-3">
            <div className="empty-halo"><span className="material-symbols-outlined" style={{ fontSize: 36 }}>warehouse</span></div>
            <p className="font-semibold text-foreground">No warehouses assigned yet</p>
            <p className="max-w-xs text-sm text-on-surface-variant">Ask the owner to assign you to a warehouse.</p>
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-xl">
          <div className="flex items-center justify-between border-b border-outline-variant/60 px-6 py-4">
            <h2 className="text-base font-semibold text-foreground">My recent requests</h2>
            <Link to="/admin/requests" className="text-xs font-semibold text-accent hover:underline">View all</Link>
          </div>
          <ul className="divide-y divide-outline-variant/60">
            {myReqs.slice(0, 5).map(r => (
              <li key={r.id} className="flex items-center gap-3 px-6 py-4 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-foreground">
                    {r.quantity.toLocaleString()} × {nameOf.product(r.productId)}
                  </div>
                  <div className="truncate text-xs text-on-surface-variant">
                    {nameOf.warehouse(r.warehouseId)} · {relTime(r.date)}
                  </div>
                </div>
                <span className={`chip ${r.status === "APPROVED" ? "chip-success" : r.status === "REJECTED" ? "chip-danger" : "chip-neutral"}`}>
                  {r.status}
                </span>
              </li>
            ))}
            {myReqs.length === 0 && <li className="p-6 text-sm text-on-surface-variant">No requests yet.</li>}
          </ul>
        </div>

        <div className="glass-card rounded-xl">
          <div className="border-b border-outline-variant/60 px-6 py-4">
            <h2 className="text-base font-semibold text-foreground">Notifications</h2>
          </div>
          <ul className="space-y-3 p-4">
            {notifs.slice(0, 5).map(n => (
              <li key={n.id} className="flex items-start gap-3 rounded-lg bg-surface-container-lowest p-3 text-sm shadow-sm">
                <span className="material-symbols-outlined mt-0.5 text-accent" style={{ fontSize: 20 }}>info</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-foreground">{n.message}</div>
                  <div className="text-xs text-on-surface-variant">{relTime(n.timestamp)}</div>
                </div>
              </li>
            ))}
            {notifs.length === 0 && <li className="p-4 text-sm text-on-surface-variant">Nothing new.</li>}
          </ul>
        </div>
      </div>
    </AdminLayout>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="glass-card rounded-2xl p-6 shadow-sm">
      <div className="flex items-start justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">{label}</span>
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/20 text-on-primary-container">
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{icon}</span>
        </div>
      </div>
      <div className="mt-3 hero-num">{value}</div>
    </div>
  );
}
