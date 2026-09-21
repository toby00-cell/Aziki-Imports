import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, formatMoney } from "@/services/api";
import { ShopLayout } from "@/components/shop-layout";
import { cart } from "@/lib/cart";
import { toast } from "sonner";

export const Route = createFileRoute("/product/$id")({
  component: ProductDetail,
});

function ProductDetail() {
  const { id } = Route.useParams();
  const { data: product, isLoading, error } = useQuery({ queryKey: ["product", id], queryFn: () => api.getProduct(id) });
  const { data: status } = useQuery({ queryKey: ["stockStatus", id], queryFn: () => api.publicStockStatus(id) });
  const [qty, setQty] = useState(1);
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <ShopLayout>
        <div className="space-y-4 py-4">
          <div className="skeleton aspect-square rounded-xl" />
          <div className="skeleton h-6 w-2/3 rounded-full" />
          <div className="skeleton h-4 w-1/3 rounded-full" />
        </div>
      </ShopLayout>
    );
  }

  if (error || !product) {
    return (
      <ShopLayout>
        <div className="mt-10 rounded-xl bg-card py-14 text-center shadow-soft">
          <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 40 }}>search_off</span>
          <div className="mt-2 text-sm font-bold text-foreground">Product not found</div>
          <button onClick={() => navigate({ to: "/" })} className="mt-4 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-gold">
            Back to shop
          </button>
        </div>
      </ShopLayout>
    );
  }

  const stockLabel = status === "OUT" ? "Out of stock" : status === "LOW" ? "Low stock" : "In stock";
  const chipClass = status === "OUT" ? "chip-danger" : status === "LOW" ? "chip-warn" : "chip-success";
  const outOfStock = status === "OUT";

  return (
    <ShopLayout>
      <div className="py-2">
        <div className="overflow-hidden rounded-xl bg-card shadow-card">
          <img src={product.image} alt={product.name} className="aspect-square w-full object-cover" />
        </div>

        <div className="mt-5">
          <div className="flex items-center gap-2">
            <span className="chip chip-neutral">{product.category}</span>
            <span className={`chip ${chipClass}`}>{stockLabel}</span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight text-foreground">{product.name}</h1>
          <div className="mt-2 font-data text-2xl font-extrabold tabular text-foreground">{formatMoney(product.price)}</div>
          <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{product.description}</p>
        </div>

        <div className="mt-6 flex items-center justify-between rounded-xl bg-card p-4 shadow-soft">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-on-surface-variant">Quantity</div>
            <div className="text-xs font-semibold text-on-surface-variant">per {product.unit}</div>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full bg-surface-container p-1">
            <button className="grid h-10 w-10 place-items-center rounded-full bg-card text-foreground shadow-soft active:scale-95" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease">
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>remove</span>
            </button>
            <div className="w-10 text-center font-data text-base font-extrabold tabular">{qty}</div>
            <button className="grid h-10 w-10 place-items-center rounded-full bg-card text-foreground shadow-soft active:scale-95" onClick={() => setQty(qty + 1)} aria-label="Increase">
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>add</span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 pb-4">
          <button
            disabled={outOfStock}
            onClick={() => { cart.add(product.id, qty); toast.success(`Added ${qty} × ${product.name} to cart`); }}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-full text-sm font-extrabold transition active:scale-[0.98] ${
              outOfStock ? "cursor-not-allowed bg-surface-container-high text-on-surface-variant" : "bg-primary text-primary-foreground shadow-gold"
            }`}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>add_shopping_cart</span>
            {outOfStock ? "Out of stock" : "Add to cart"}
          </button>
          <button
            disabled={outOfStock}
            onClick={() => { cart.add(product.id, qty); navigate({ to: "/cart" }); }}
            className="min-h-12 rounded-full border border-outline-variant bg-card text-sm font-extrabold text-foreground transition active:scale-[0.98] disabled:opacity-50"
          >
            Buy now
          </button>
        </div>
      </div>
    </ShopLayout>
  );
}
