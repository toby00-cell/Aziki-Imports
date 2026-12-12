import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { getCurrentUser, logout, type User, isManager } from "@/services/api";
import { cn } from "@/lib/utils";
import { queueCount, syncOfflineQueue } from "@/lib/offline-queue";
import { toast } from "sonner";

/** Shows a badge with the number of withdrawals queued while offline, and
 * automatically replays the queue the moment connectivity returns — this
 * runs at the layout level so it fires regardless of which admin page the
 * Owner/Admin is currently on, not only while sitting on Record Withdrawal. */
function useOfflineQueueBadge() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const refresh = () => setCount(queueCount());
    refresh();
    window.addEventListener("offline-queue-changed", refresh);

    const onOnline = async () => {
      const before = queueCount();
      if (before === 0) return;
      const { synced, failed } = await syncOfflineQueue();
      setCount(queueCount());
      if (synced > 0) toast.success(`${synced} offline ${synced === 1 ? "entry" : "entries"} synced`);
      if (failed > 0) toast.error(`${failed} offline ${failed === 1 ? "entry" : "entries"} need review`);
    };
    window.addEventListener("online", onOnline);

    return () => {
      window.removeEventListener("offline-queue-changed", refresh);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return count;
}

type NavItem = {
  to: string;
  label: string;
  icon: string;
  ownerOnly?: boolean;
  staffOnly?: boolean;
  exact?: boolean;
  primaryMobile?: boolean;
};

const NAV: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: "dashboard", exact: true, ownerOnly: true, primaryMobile: true },
  { to: "/admin/my", label: "My workspace", icon: "dashboard", staffOnly: true, primaryMobile: true },
  { to: "/admin/warehouses", label: "Locations", icon: "warehouse", primaryMobile: true },
  { to: "/admin/products", label: "Stock items", icon: "inventory_2" },
  { to: "/admin/items", label: "Website items", icon: "sell", ownerOnly: true },
  { to: "/admin/imports", label: "Record Import", icon: "call_received", ownerOnly: true },
  { to: "/admin/withdrawals", label: "Take Out Stock", icon: "call_made", ownerOnly: true },
  { to: "/admin/requests/new", label: "New Request", icon: "send", staffOnly: true, primaryMobile: true },
  { to: "/admin/requests", label: "Pending Requests", icon: "inbox", ownerOnly: true },
  { to: "/admin/requests", label: "My Requests", icon: "inbox", staffOnly: true, primaryMobile: true },
  { to: "/admin/restock", label: "Restock", icon: "shopping_cart_checkout", ownerOnly: true },
  { to: "/admin/reconciliation", label: "Reconciliation", icon: "fact_check", ownerOnly: true },
  { to: "/admin/activity", label: "Activity", icon: "monitoring", ownerOnly: true, primaryMobile: true },
  { to: "/admin/invoices", label: "Invoices", icon: "request_quote", ownerOnly: true, primaryMobile: true },
  { to: "/admin/orders", label: "Orders", icon: "receipt_long", ownerOnly: true },
  { to: "/admin/website", label: "Website", icon: "language", ownerOnly: true },
  { to: "/admin/visitors", label: "Visitors", icon: "public", ownerOnly: true },
  { to: "/admin/payments", label: "Payments & delivery", icon: "payments", ownerOnly: true },
  { to: "/admin/transactions", label: "History", icon: "history", primaryMobile: true },
  { to: "/admin/reports", label: "Reports", icon: "bar_chart", ownerOnly: true },
  { to: "/admin/alerts", label: "Alerts", icon: "notifications" },
  { to: "/admin/staff", label: "Team", icon: "group", ownerOnly: true },
  { to: "/admin/billing", label: "Plan & billing", icon: "workspace_premium", ownerOnly: true },
  { to: "/admin/money", label: "Money", icon: "account_balance_wallet", ownerOnly: true },
  { to: "/admin/tax", label: "Tax", icon: "receipt_long", ownerOnly: true },
  { to: "/admin/monthly-report", label: "Monthly report", icon: "summarize", ownerOnly: true },
  { to: "/admin/referral", label: "Refer and earn", icon: "redeem", ownerOnly: true },
];

const GROUP: Record<string, string> = {
  "/admin/warehouses": "Stock", "/admin/products": "Stock", "/admin/imports": "Stock", "/admin/withdrawals": "Stock",
  "/admin/requests": "Stock", "/admin/requests/new": "Stock", "/admin/reconciliation": "Stock", "/admin/restock": "Stock", "/admin/transactions": "Stock",
  "/admin/invoices": "Sell", "/admin/orders": "Sell", "/admin/items": "Sell", "/admin/website": "Sell", "/admin/visitors": "Sell", "/admin/payments": "Sell",
  "/admin/activity": "Business", "/admin/reports": "Business", "/admin/alerts": "Business", "/admin/staff": "Business", "/admin/billing": "Business", "/admin/referral": "Business", "/admin/money": "Business", "/admin/monthly-report": "Business", "/admin/tax": "Business",
};

function isActive(item: NavItem, path: string) {
  return item.exact ? path === item.to : path === item.to || path.startsWith(item.to + "/");
}

export function AdminLayout({ children, title }: { children: ReactNode; title: string }) {
  const unsyncedCount = useOfflineQueueBadge();
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const path = useRouterState({ select: s => s.location.pathname });

  useEffect(() => {
    const u = getCurrentUser();
    if (!u) { navigate({ to: "/login" }); return; }
    setUser(u);
  }, [navigate]);

  useEffect(() => { setMenuOpen(false); }, [path]);

  if (!user) {
    return <div className="grid min-h-screen place-items-center bg-surface text-sm text-on-surface-variant">Loading…</div>;
  }

  const items = NAV.filter(n => {
    if (n.ownerOnly && !isManager(user)) return false;
    if (n.staffOnly && user.role !== "STAFF") return false;
    return true;
  });
  const mobileItems = items.filter(n => n.primaryMobile).slice(0, 4);

  return (
    <div className="min-h-screen bg-surface">
      {/* Persistent desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sidebar-primary text-sidebar-primary-foreground">
            <span className="material-symbols-outlined">local_shipping</span>
          </div>
          <div className="min-w-0">
            <div className="truncate text-base font-extrabold leading-tight">Thousnd Business</div>
            <div className="text-xs text-sidebar-foreground/60">Stock, sales and your online store</div>
          </div>
        </div>
        <NavList items={items} path={path} />
        <div className="border-t border-sidebar-border p-4">
          <div className="mb-3 px-1">
            <div className="truncate text-sm font-bold">{user.name}</div>
            <div className="truncate text-xs text-sidebar-foreground/60">
              {user.role === "OWNER_ADMIN" ? "Owner" : user.role === "MANAGER" ? "Manager" : "Staff"} · {user.email}
            </div>
          </div>
          <button
            onClick={() => { logout(); navigate({ to: "/login" }); }}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sidebar-accent text-sm font-bold text-sidebar-accent-foreground transition active:scale-[0.98]"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>logout</span> Sign out
          </button>
        </div>
      </aside>

      <div className="lg:pl-72">
        <div className="app-shell relative min-h-screen bg-surface pb-28 lg:pb-12">
          {/* Blurred app bar */}
          <header className="blur-bar sticky top-0 z-30 flex h-16 items-center gap-3 px-5 lg:h-20 lg:px-8">
            <button
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-foreground transition hover:bg-surface-container active:scale-95 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <h1 className="min-w-0 flex-1 truncate font-display text-xl font-bold tracking-tight text-foreground lg:text-2xl">{title}</h1>
            {unsyncedCount > 0 && (
              <span
                className="flex items-center gap-1 rounded-full bg-warn/20 px-2.5 py-1 text-[11px] font-semibold text-warn-foreground"
                title="Withdrawals recorded offline, waiting to sync"
              >
                <span className="material-symbols-outlined text-[14px]">cloud_off</span>
                {unsyncedCount} unsynced
              </span>
            )}
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-extrabold text-primary-foreground shadow-gold">
              {user.name.slice(0, 1)}
            </div>
          </header>

          <div className="px-5 pt-2 lg:px-8 lg:pt-4">{children}</div>


          {/* Floating bottom nav (mobile) */}
          <nav className="fixed bottom-0 left-0 right-0 z-40 pb-3 lg:hidden">
            <div className="app-shell px-4">
              <div className="flex items-center justify-around rounded-2xl border border-outline-variant bg-card/95 px-2 py-2 shadow-card backdrop-blur">
                {mobileItems.map(item => {
                  const active = isActive(item, path);
                  return (
                    <Link
                      key={item.to + item.label}
                      to={item.to as "/admin"}
                      className="flex min-w-0 flex-1 basis-0 flex-col items-center gap-1 px-1 py-0.5 text-[10px] font-bold text-on-surface-variant"
                    >
                      <span
                        className={cn(
                          "grid h-11 w-11 place-items-center rounded-full transition active:scale-95",
                          active ? "bg-primary text-primary-foreground shadow-gold" : "text-on-surface-variant",
                        )}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 22 }}>{item.icon}</span>
                      </span>
                      <span className={cn("truncate", active && "text-foreground")}>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </nav>
        </div>
      </div>


      {/* Slide-over menu */}
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-foreground/50 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-[78%] max-w-xs flex-col rounded-r-2xl bg-sidebar text-sidebar-foreground shadow-modal">
            <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sidebar-primary text-sidebar-primary-foreground">
                <span className="material-symbols-outlined">local_shipping</span>
              </div>
              <div className="min-w-0">
                <div className="truncate text-base font-extrabold leading-tight">Thousnd Business</div>
                <div className="text-xs text-sidebar-foreground/60">Stock, sales and your online store</div>
              </div>
            </div>
            <NavList items={items} path={path} />
            <div className="border-t border-sidebar-border p-4">
              <div className="mb-3 px-1">
                <div className="truncate text-sm font-bold">{user.name}</div>
                <div className="truncate text-xs text-sidebar-foreground/60">
                  {user.role === "OWNER_ADMIN" ? "Owner" : user.role === "MANAGER" ? "Manager" : "Staff"} · {user.email}
                </div>
              </div>
              <button
                onClick={() => { logout(); navigate({ to: "/login" }); }}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sidebar-accent text-sm font-bold text-sidebar-accent-foreground transition active:scale-[0.98]"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>logout</span> Sign out
              </button>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
const GROUP_ORDER = ["", "Stock", "Sell", "Business"];

function NavList({ items: unsorted, path }: { items: NavItem[]; path: string }) {
  // Keep the order inside each group, and put the groups in a fixed order.
  const items = [...unsorted].sort((x, y) => GROUP_ORDER.indexOf(GROUP[x.to] ?? "") - GROUP_ORDER.indexOf(GROUP[y.to] ?? ""));
  let last = "";
  return (
    <nav className="flex-1 overflow-y-auto p-3">
      {items.map(item => {
        const active = isActive(item, path);
        const group = GROUP[item.to] ?? "";
        const heading = group && group !== last ? group : "";
        if (group) last = group;
        return (
          <div key={item.to + item.label}>
            {heading && <div className="nav-group">{heading}</div>}
            <Link
              to={item.to as "/admin"}
              className={cn(
                "my-0.5 flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
