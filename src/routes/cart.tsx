import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, formatMoney } from "@/services/api";
import { ShopLayout } from "@/components/shop-layout";
import { cart, useCart } from "@/lib/cart";

export const Route = createFileRoute("/cart")({ component: CartPage });

function CartPage() {
  const items = useCart();
  const { data: products = [], isLoading } = useQuery({ queryKey: ["products"], queryFn: api.listProducts });
  const navigate = useNavigate();

  const rows = items.map(i => {
    const p = products.find(x => x.id === i.productId);
    return p ? { product: p, quantity: i.quantity, subtotal: p.price * i.quantity } : null;
  }).filter(Boolean) as { product: typeof products[number]; quantity: number; subtotal: number }[];

  const total = rows.reduce((s, r) => s + r.subtotal, 0);

  return (
    <ShopLayout>
      <div className="py-2">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">Your cart</h1>
        <p className="mt-1 text-xs font-semibold text-on-surface-variant">
          {rows.length} item{rows.length === 1 ? "" : "s"} ready for checkout
        </p>

        {isLoading && items.length > 0 && (
          <div className="mt-5 space-y-3">
            {Array.from({ length: 2 }).map((_, i) => <div key={i} className="skeleton h-24 rounded-xl" />)}
          </div>
        )}

        {!isLoading && rows.length === 0 && (
          <div className="mt-8 rounded-xl bg-card py-14 text-center shadow-soft">
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 40 }}>shopping_cart_off</span>
            <div className="mt-2 text-sm font-bold text-foreground">Your cart is empty</div>
            <div className="mt-1 text-xs text-on-surface-variant">Browse the catalog and add some gear.</div>
            <Link to="/" className="mt-5 inline-block rounded-full bg-primary px-6 py-3 text-xs font-extrabold text-primary-foreground shadow-gold">
              Start shopping
            </Link>
          </div>
        )}

        {rows.length > 0 && (
          <>
            <div className="mt-5 space-y-3">
              {rows.map(r => (
                <div key={r.product.id} className="flex gap-3 rounded-xl bg-card p-3 shadow-soft">
                  <img src={r.product.image} alt={r.product.name} className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-extrabold text-foreground">{r.product.name}</div>
                        <div className="mt-0.5 text-[11px] font-semibold text-on-surface-variant">
                          {formatMoney(r.product.price)} / {r.product.unit}
                        </div>
                      </div>
                      <button
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-on-surface-variant transition hover:bg-surface-container hover:text-destructive"
                        onClick={() => cart.remove(r.product.id)}
                        aria-label="Remove"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 20 }}>delete</span>
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1 rounded-full bg-surface-container p-1">
                        <button className="grid h-8 w-8 place-items-center rounded-full bg-card shadow-soft active:scale-95" onClick={() => cart.setQty(r.product.id, r.quantity - 1)} aria-label="Decrease">
                          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>remove</span>
                        </button>
                        <div className="w-7 text-center font-data text-sm font-extrabold tabular">{r.quantity}</div>
                        <button className="grid h-8 w-8 place-items-center rounded-full bg-card shadow-soft active:scale-95" onClick={() => cart.setQty(r.product.id, r.quantity + 1)} aria-label="Increase">
                          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
                        </button>
                      </div>
                      <div className="font-data text-base font-extrabold tabular text-foreground">{formatMoney(r.subtotal)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl bg-card p-5 shadow-card">
              <h2 className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-on-surface-variant">Order summary</h2>
              <div className="mt-3 space-y-2 text-sm font-semibold">
                <div className="flex justify-between"><span className="text-on-surface-variant">Subtotal</span><span className="tabular">{formatMoney(total)}</span></div>
                <div className="flex justify-between"><span className="text-on-surface-variant">Delivery</span><span className="text-on-surface-variant">At checkout</span></div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-outline-variant pt-3">
                <span className="text-sm font-extrabold">Total</span>
                <span className="font-data text-xl font-extrabold tabular">{formatMoney(total)}</span>
              </div>
              <button
                onClick={() => navigate({ to: "/checkout" })}
                className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-extrabold text-primary-foreground shadow-gold transition active:scale-[0.98]"
              >
                Checkout
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_forward</span>
              </button>
            </div>
          </>
        )}
      </div>
    </ShopLayout>
  );
}
