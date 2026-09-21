import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { api, formatMoney } from "@/services/api";
import { ShopLayout } from "@/components/shop-layout";
import { cart } from "@/lib/cart";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aziki Imports — Shop imported goods online" },
      { name: "description", content: "Browse sneakers, apparel, electronics and accessories. Fast delivery across Nigeria." },
      { property: "og:title", content: "Aziki Imports — Shop imported goods online" },
      { property: "og:description", content: "Browse sneakers, apparel, electronics and accessories." },
    ],
  }),
  component: StorefrontPage,
});

function StorefrontPage() {
  const { data: products = [], isLoading, error } = useQuery({ queryKey: ["products"], queryFn: api.listProducts });
  const [cat, setCat] = useState<string>("All Categories");

  const categories = useMemo(() => ["All Categories", ...Array.from(new Set(products.map(p => p.category)))], [products]);
  const filtered = products.filter(p => cat === "All Categories" || p.category === cat);

  return (
    <ShopLayout>
      <div className="pt-2">
        <div className="rounded-xl bg-primary p-6 text-primary-foreground shadow-gold">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] opacity-70">Aziki Import Store</div>
          <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight tracking-tight">Warehouse-grade gear, ready to ship</h1>
          <p className="mt-2 text-xs font-semibold opacity-80">Live stock straight from our Lagos & Port Harcourt hubs.</p>
        </div>

        {/* Category pills */}
        <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {categories.map(c => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold transition active:scale-95 ${
                cat === c
                  ? "bg-foreground text-surface"
                  : "bg-card text-on-surface-variant shadow-soft hover:bg-surface-container"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 gap-4 py-6 lg:grid-cols-4 lg:gap-6">
        {isLoading && Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl bg-card shadow-soft">
            <div className="skeleton aspect-square" />
            <div className="space-y-2 p-4">
              <div className="skeleton h-4 w-3/4 rounded-full" />
              <div className="skeleton h-4 w-1/2 rounded-full" />
            </div>
          </div>
        ))}
        {!isLoading && error && (
          <div className="col-span-full rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center text-sm font-semibold text-destructive">
            We couldn't load the catalog. Please refresh the page.
          </div>
        )}
        {!isLoading && !error && filtered.map(p => (
          <ProductCard key={p.id} id={p.id} name={p.name} description={p.description} price={p.price} image={p.image} />
        ))}
        {!isLoading && !error && filtered.length === 0 && (
          <div className="col-span-full rounded-xl bg-card py-14 text-center shadow-soft">
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 40 }}>inventory_2</span>
            <div className="mt-2 text-sm font-bold text-foreground">
              {products.length === 0 ? "No products yet" : "Nothing in this category"}
            </div>
            <div className="mt-1 text-xs text-on-surface-variant">Try another category.</div>
          </div>
        )}
      </div>
    </ShopLayout>
  );
}

function ProductCard({ id, name, description, price, image }: { id: string; name: string; description: string; price: number; image: string }) {
  const { data: status } = useQuery({ queryKey: ["stockStatus", id], queryFn: () => api.publicStockStatus(id) });
  const outOfStock = status === "OUT";

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl bg-card shadow-soft transition hover:shadow-card">
      <Link to="/product/$id" params={{ id }} className="relative block">
        <div className="aspect-square overflow-hidden bg-surface-container">
          <img
            src={image}
            alt={name}
            className={`h-full w-full object-cover transition group-hover:scale-105 ${outOfStock ? "grayscale opacity-70" : ""}`}
            loading="lazy"
          />
        </div>
        {/* Stock badge overlay */}
        <div className="absolute left-3 top-3">
          {status === "OUT" ? (
            <span className="chip chip-neutral bg-foreground/85 !text-surface">Out of stock</span>
          ) : status === "LOW" ? (
            <span className="chip chip-warn">
              <span className="material-symbols-outlined" style={{ fontSize: 13 }}>warning</span>
              Low stock
            </span>
          ) : (
            <span className="chip chip-success">
              <span className="material-symbols-outlined" style={{ fontSize: 10 }}>circle</span>
              In stock
            </span>
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link to="/product/$id" params={{ id }} className="line-clamp-1 text-sm font-extrabold text-foreground">{name}</Link>
        <p className="mt-1 line-clamp-2 text-[11px] font-medium text-on-surface-variant">{description}</p>
        <div className="mt-3 flex items-end justify-between gap-2">
          <div className={`font-data text-lg font-extrabold tabular ${outOfStock ? "text-on-surface-variant" : "text-foreground"}`}>{formatMoney(price)}</div>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => { cart.add(id, 1); toast.success(`Added ${name} to cart`); }}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition active:scale-95 ${
              outOfStock
                ? "cursor-not-allowed bg-surface-container-high text-on-surface-variant"
                : "bg-primary text-primary-foreground shadow-gold hover:brightness-105"
            }`}
            aria-label={outOfStock ? "Notify me" : "Add to cart"}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 22 }}>
              {outOfStock ? "notifications" : "add_shopping_cart"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
