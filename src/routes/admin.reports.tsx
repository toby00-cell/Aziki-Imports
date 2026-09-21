import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, getCurrentUser } from "@/services/api";
import { BarChart3, TrendingUp, Warehouse as WIcon } from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/reports")({ component: ReportsPage });

function ReportsPage() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  useEffect(() => { if (user && user.role !== "OWNER_ADMIN") { toast.error("Owner only"); navigate({ to: "/admin" }); } }, [user, navigate]);

  const { data: movement = [], isLoading: mLoad, error: mErr } = useQuery({ queryKey: ["stockMovement"], queryFn: () => api.stockMovementByDay(14) });
  const { data: best = [], isLoading: bLoad, error: bErr } = useQuery({ queryKey: ["bestSelling"], queryFn: api.bestSellingProducts });
  const { data: warehouseBreak = [], isLoading: wLoad, error: wErr } = useQuery({ queryKey: ["warehouseValue"], queryFn: api.warehouseValueBreakdown });

  const totalIn = movement.reduce((s, m) => s + m.in, 0);
  const totalOut = movement.reduce((s, m) => s + m.out, 0);
  const topSellerUnits = best[0]?.quantity ?? 0;

  return (
    <AdminLayout title="Reports & analytics">
      <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <BarChart3 className="h-4 w-4" /> A quick view of stock movement, top products, and warehouse value.
      </div>

      {/* Hero KPI row */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiTile label="STOCK IN · 14D" value={totalIn.toLocaleString()} trendDir="up" trendText="Inbound units" icon="south_west" />
        <KpiTile label="STOCK OUT · 14D" value={totalOut.toLocaleString()} trendDir="down" trendText="Outbound units" icon="north_east" />
        <KpiTile label="TOP SELLER UNITS" value={topSellerUnits.toLocaleString()} trendDir="up" trendText={best[0]?.name ?? "—"} icon="local_fire_department" />
      </div>


      {/* Movement */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <TrendingUp className="h-4 w-4 text-foreground" /> Stock movement — last 14 days
        </h2>
        {mErr ? <ErrorLine /> : mLoad ? <SkeletonLine /> : movement.length === 0 ? (
          <EmptyLine msg="No movement yet." />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer>
              <LineChart data={movement} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={d => d.slice(5)} fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="in" name="In" stroke="#14804A" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="out" name="Out" stroke="#BA1A1A" strokeWidth={2} dot={false} />

              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Best sellers */}
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <h2 className="mb-3 text-sm font-semibold">Best-selling products (by units sold)</h2>
          {bErr ? <ErrorLine /> : bLoad ? <SkeletonLine /> : best.length === 0 ? (
            <EmptyLine msg="No sales yet — orders from the storefront will appear here." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer>
                <BarChart data={best} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={10} interval={0} angle={-15} textAnchor="end" height={60} />
                  <YAxis fontSize={11} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="quantity" name="Units sold" fill="#F5B301" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Warehouse value */}
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <WIcon className="h-4 w-4 text-foreground" /> Stock value by warehouse
          </h2>
          {wErr ? <ErrorLine /> : wLoad ? <SkeletonLine /> : warehouseBreak.length === 0 ? (
            <EmptyLine msg="No warehouses to report." />
          ) : (
            <ul className="divide-y">
              {warehouseBreak.map(w => {
                const max = Math.max(...warehouseBreak.map(x => x.value), 1);
                const pct = Math.round((w.value / max) * 100);
                return (
                  <li key={w.warehouseId} className="py-3">
                    <div className="flex items-baseline justify-between text-sm">
                      <div className="font-medium">{w.name}</div>
                      <div className="font-bold">{formatMoney(w.value)}</div>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">{w.units.toLocaleString()} units</div>
                    <div className="mt-2 h-2 rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

function SkeletonLine() {
  return <div className="skeleton h-56 w-full" />;
}
function ErrorLine() {
  return <div className="grid h-56 place-items-center text-sm text-destructive">Could not load this chart.</div>;
}
function EmptyLine({ msg }: { msg: string }) {
  return (
    <div className="grid h-56 place-items-center gap-2 text-center">
      <div className="empty-halo"><span className="material-symbols-outlined" style={{ fontSize: 30 }}>bar_chart</span></div>
      <div className="text-sm text-on-surface-variant">{msg}</div>
    </div>
  );
}

function KpiTile({ label, value, trendDir, trendText, icon }: {
  label: string; value: string; trendDir: "up" | "down"; trendText: string; icon: string;
}) {
  return (
    <div className="glass-card rounded-2xl p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">{label}</span>
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/20 text-on-primary-container">
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{icon}</span>
        </div>
      </div>
      <div className="mt-3 hero-num">{value}</div>
      <div className={`mt-2 flex items-center gap-1 text-xs font-semibold ${trendDir === "up" ? "text-success" : "text-destructive"}`}>
        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{trendDir === "up" ? "trending_up" : "trending_down"}</span>
        <span className="truncate">{trendText}</span>
      </div>
    </div>
  );
}

