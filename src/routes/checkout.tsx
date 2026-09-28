import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { api, formatMoney } from "@/services/api";
import { ShopLayout } from "@/components/shop-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cart, useCart } from "@/lib/cart";
import { toast } from "sonner";
import { CreditCard, Lock } from "lucide-react";

export const Route = createFileRoute("/checkout")({ component: CheckoutPage });

const schema = z.object({
  name: z.string().trim().min(2, "Name is required").max(100),
  phone: z.string().trim().min(7, "Valid phone required").max(20),
  email: z.string().trim().email("Valid email required").max(255),
  address: z.string().trim().min(6, "Delivery address required").max(300),
});

function loadPaystackScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as any).PaystackPop) return resolve();
    const existing = document.querySelector('script[src="https://js.paystack.co/v1/inline.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Paystack script failed to load")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Paystack script failed to load"));
    document.head.appendChild(script);
  });
}

function CheckoutPage() {
  const items = useCart();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: api.listProducts });
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [submitting, setSubmitting] = useState(false);

  const rows = items.map(i => {
    const p = products.find(x => x.id === i.productId);
    return p ? { product: p, quantity: i.quantity, subtotal: p.price * i.quantity, price: p.price } : null;
  }).filter(Boolean) as { product: typeof products[number]; quantity: number; subtotal: number; price: number }[];
  const total = rows.reduce((s, r) => s + r.subtotal, 0);

  async function submit() {
    const parsed = schema.safeParse(form);
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    if (rows.length === 0) { toast.error("Your cart is empty"); return; }
    setSubmitting(true);

    // Re-check live stock immediately before payment — not the quantities
    // the cart page loaded with — so two customers can't both "buy" the
    // last unit of something.
    const availability = await api.checkStockAvailability(
      rows.map(r => ({ productId: r.product.id, quantity: r.quantity }))
    );
    if (!availability.ok) {
      setSubmitting(false);
      availability.shortfalls.forEach(s => {
        toast.error(
          s.available === 0
            ? `${s.name} just sold out — please remove it from your cart`
            : `Only ${s.available} of ${s.name} left — please update the quantity in your cart`
        );
      });
      return;
    }

    // Create the order first — this is what atomically locks and deducts
    // the stock (server-side), same as before. Payment is confirmed next.
    const order = await api.placeOrder({
      customerName: form.name, phone: form.phone, email: form.email, address: form.address,
      items: rows.map(r => ({ productId: r.product.id, quantity: r.quantity, price: r.price })),
      total,
    });

    // Real Paystack popup — loaded via the <script> tag in index.html.
    try {
      await loadPaystackScript();
    } catch {
      setSubmitting(false);
      toast.error("Payment could not start — Paystack failed to load. Check your connection and try again.");
      return;
    }
    const PaystackPop = (window as any).PaystackPop;

    const paystack = PaystackPop.setup({
      key: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY,
      email: form.email,
      amount: order.total, // already in kobo, matches what Paystack expects
      ref: `order_${order.id}_${Date.now()}`,
      callback: (transaction: { reference: string }) => {
        api.verifyPayment(order.id, transaction.reference)
          .then(() => {
            cart.clear();
            navigate({ to: "/order-confirmation", search: { id: order.id } });
          })
          .catch(() => {
            setSubmitting(false);
            toast.error(
              "Payment succeeded but we couldn't verify it automatically. " +
              "Your order is saved as unpaid — contact support with reference: " + transaction.reference
            );
          });
      },
      onClose: () => {
        setSubmitting(false);
        toast.info("Payment cancelled — your order is saved but still unpaid.");
      },
    });
    paystack.openIframe();
  }

  return (
    <ShopLayout>
      <div className="py-2">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">Checkout</h1>
        <p className="mt-1 text-xs font-semibold text-on-surface-variant">Delivery details and payment</p>

        <div className="mt-5 space-y-5 pb-4">
          <div className="rounded-xl bg-card p-5 shadow-soft">
            <h2 className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-on-surface-variant">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>local_shipping</span>
              Delivery details
            </h2>
            <div className="mt-4 grid gap-3">
              <div>
                <Label htmlFor="name" className="text-xs font-bold">Full name</Label>
                <Input id="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Jane Doe" className="mt-1 h-12 rounded-xl" />
              </div>
              <div>
                <Label htmlFor="phone" className="text-xs font-bold">Phone</Label>
                <Input id="phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+234 801 234 5678" className="mt-1 h-12 rounded-xl" />
              </div>
              <div>
                <Label htmlFor="email" className="text-xs font-bold">Email</Label>
                <Input id="email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="jane@example.com" className="mt-1 h-12 rounded-xl" />
              </div>
              <div>
                <Label htmlFor="address" className="text-xs font-bold">Delivery address</Label>
                <Textarea id="address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Street, area, city, state" className="mt-1 rounded-xl" />
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-on-surface-variant">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>receipt_long</span>
              Order summary
            </h2>
            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1 text-sm font-semibold">
              {rows.map(r => (
                <div key={r.product.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0 truncate text-on-surface-variant">{r.quantity} × {r.product.name}</div>
                  <div className="shrink-0 tabular">{formatMoney(r.subtotal)}</div>
                </div>
              ))}
              {rows.length === 0 && <div className="text-on-surface-variant">Cart is empty.</div>}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-outline-variant pt-4">
              <span className="text-sm font-extrabold">Total</span>
              <span className="font-data text-xl font-extrabold tabular">{formatMoney(total)}</span>
            </div>
            <button
              disabled={submitting}
              onClick={submit}
              className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-extrabold text-primary-foreground shadow-gold transition active:scale-[0.98] disabled:opacity-60"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>credit_card</span>
              {submitting ? "Processing…" : `Pay ${formatMoney(total)} with Paystack`}
            </button>
            <div className="mt-2 flex items-center justify-center gap-1 text-[11px] font-semibold text-on-surface-variant">
              <span className="material-symbols-outlined" style={{ fontSize: 13 }}>lock</span> Secure payment via Paystack
            </div>
          </div>
        </div>
      </div>
    </ShopLayout>
  );
}