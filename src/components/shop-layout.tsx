import { Link, useRouterState } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

const DESKTOP_LINKS = [
  { to: "/shop", label: "Shop", icon: "storefront" },
  { to: "/cart", label: "Cart", icon: "shopping_cart" },
  { to: "/checkout", label: "Checkout", icon: "credit_card" },
];

export function ShopLayout({ children }: { children: ReactNode }) {
  const cart = useCart();
  const count = cart.reduce((s, i) => s + i.quantity, 0);
  const path = useRouterState({ select: s => s.location.pathname });

  const isProduct = path.startsWith("/product/");

  return (
    <div className="min-h-screen bg-surface">
      <div className="app-shell relative min-h-screen pb-28 lg:pb-14">
        <header className="blur-bar sticky top-0 z-30 flex h-16 items-center gap-3 px-5 lg:h-20 lg:px-8">
          {isProduct ? (
            <Link to="/" aria-label="Back" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-foreground transition hover:bg-surface-container active:scale-95">
              <span className="material-symbols-outlined">arrow_back</span>
            </Link>
          ) : (
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-gold">
              <span className="material-symbols-outlined">local_shipping</span>
            </div>
          )}
          <Link to="/" className="min-w-0 flex-1 truncate text-lg font-extrabold tracking-tight text-foreground lg:flex-none lg:text-xl">
            Aziki Imports
          </Link>

          {/* Desktop nav */}
          <nav className="ml-6 hidden flex-1 items-center gap-1 lg:flex">
            {DESKTOP_LINKS.filter(l => l.to !== "/cart").map(l => {
              const active = l.to === "/" ? path === "/" : path.startsWith(l.to);
              return (
                <Link
                  key={l.to}
                  to={l.to as "/"}
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold transition",
                    active ? "bg-primary text-primary-foreground shadow-gold" : "text-on-surface-variant hover:bg-surface-container hover:text-foreground",
                  )}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{l.icon}</span>
                  {l.label}
                </Link>
              );
            })}
          </nav>

          <Link
            to="/cart"
            className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-foreground transition hover:bg-surface-container active:scale-95"
            aria-label="Cart"
          >
            <span className="material-symbols-outlined">shopping_cart</span>
            {count > 0 && (
              <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">
                {count}
              </span>
            )}
          </Link>
        </header>

        <main className="px-5 pt-2 lg:px-8 lg:pt-6">{children}</main>

        <nav className="fixed bottom-0 left-0 right-0 z-40 pb-3 lg:hidden">
          <div className="app-shell px-4">
            <div className="flex items-center justify-around rounded-2xl border border-outline-variant bg-card/95 px-2 py-2 shadow-card backdrop-blur">
              {DESKTOP_LINKS.map(l => (
                <BottomLink
                  key={l.to}
                  to={l.to}
                  icon={l.icon}
                  label={l.label}
                  active={l.to === "/" ? path === "/" : path === l.to}
                />
              ))}
            </div>
          </div>
        </nav>
      </div>
    </div>
  );
}

function BottomLink({ to, icon, label, active }: { to: string; icon: string; label: string; active: boolean }) {
  return (
    <Link
      to={to as "/"}
      className="flex min-w-16 flex-col items-center gap-1 px-1 py-0.5 text-[10px] font-bold text-on-surface-variant"
    >
      <span
        className={cn(
          "grid h-11 w-11 place-items-center rounded-full transition active:scale-95",
          active ? "bg-primary text-primary-foreground shadow-gold" : "text-on-surface-variant",
        )}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 22 }}>{icon}</span>
      </span>
      <span className={cn("truncate", active && "text-foreground")}>{label}</span>
    </Link>
  );
}
