import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { n as stringType, t as objectType } from "./types-Q35Cf-Qg.js";
import { a as formatMoney, r as api } from "./api-u5osHFtK.js";
import { o as toast } from "./router-BoFB7gWr.js";
import { n as cart, r as useCart, t as ShopLayout } from "./shop-layout-DpA7xCY7.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as Label } from "./label-Cu0-nJIx.js";
import { t as Textarea } from "./textarea-DvbS4LXT.js";
//#region src/routes/checkout.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var schema = objectType({
	name: stringType().trim().min(2, "Name is required").max(100),
	phone: stringType().trim().min(7, "Valid phone required").max(20),
	email: stringType().trim().email("Valid email required").max(255),
	address: stringType().trim().min(6, "Delivery address required").max(300)
});
function loadPaystackScript() {
	return new Promise((resolve, reject) => {
		if (window.PaystackPop) return resolve();
		const existing = document.querySelector("script[src=\"https://js.paystack.co/v1/inline.js\"]");
		if (existing) {
			existing.addEventListener("load", () => resolve());
			existing.addEventListener("error", () => reject(/* @__PURE__ */ new Error("Paystack script failed to load")));
			return;
		}
		const script = document.createElement("script");
		script.src = "https://js.paystack.co/v1/inline.js";
		script.async = true;
		script.onload = () => resolve();
		script.onerror = () => reject(/* @__PURE__ */ new Error("Paystack script failed to load"));
		document.head.appendChild(script);
	});
}
function CheckoutPage() {
	const items = useCart();
	const { data: products = [] } = useQuery({
		queryKey: ["products"],
		queryFn: api.listProducts
	});
	const navigate = useNavigate();
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		phone: "",
		email: "",
		address: ""
	});
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const rows = items.map((i) => {
		const p = products.find((x) => x.id === i.productId);
		return p ? {
			product: p,
			quantity: i.quantity,
			subtotal: p.price * i.quantity,
			price: p.price
		} : null;
	}).filter(Boolean);
	const total = rows.reduce((s, r) => s + r.subtotal, 0);
	async function submit() {
		const parsed = schema.safeParse(form);
		if (!parsed.success) {
			toast.error(parsed.error.issues[0].message);
			return;
		}
		if (rows.length === 0) {
			toast.error("Your cart is empty");
			return;
		}
		setSubmitting(true);
		const availability = await api.checkStockAvailability(rows.map((r) => ({
			productId: r.product.id,
			quantity: r.quantity
		})));
		if (!availability.ok) {
			setSubmitting(false);
			availability.shortfalls.forEach((s) => {
				toast.error(s.available === 0 ? `${s.name} just sold out — please remove it from your cart` : `Only ${s.available} of ${s.name} left — please update the quantity in your cart`);
			});
			return;
		}
		const order = await api.placeOrder({
			customerName: form.name,
			phone: form.phone,
			email: form.email,
			address: form.address,
			items: rows.map((r) => ({
				productId: r.product.id,
				quantity: r.quantity,
				price: r.price
			})),
			total
		});
		try {
			await loadPaystackScript();
		} catch {
			setSubmitting(false);
			toast.error("Payment could not start — Paystack failed to load. Check your connection and try again.");
			return;
		}
		window.PaystackPop.setup({
			key: "pk_test_4e195956138f4f208cc9b97553145776a2e70aef",
			email: form.email,
			amount: order.total,
			ref: `order_${order.id}_${Date.now()}`,
			callback: (transaction) => {
				api.verifyPayment(order.id, transaction.reference).then(() => {
					cart.clear();
					navigate({
						to: "/order-confirmation",
						search: { id: order.id }
					});
				}).catch(() => {
					setSubmitting(false);
					toast.error("Payment succeeded but we couldn't verify it automatically. Your order is saved as unpaid — contact support with reference: " + transaction.reference);
				});
			},
			onClose: () => {
				setSubmitting(false);
				toast.info("Payment cancelled — your order is saved but still unpaid.");
			}
		}).openIframe();
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "py-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-extrabold tracking-tight text-foreground",
				children: "Checkout"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-xs font-semibold text-on-surface-variant",
				children: "Delivery details and payment"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 space-y-5 pb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl bg-card p-5 shadow-soft",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-on-surface-variant",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined",
							style: { fontSize: 16 },
							children: "local_shipping"
						}), "Delivery details"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "name",
								className: "text-xs font-bold",
								children: "Full name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "name",
								value: form.name,
								onChange: (e) => setForm({
									...form,
									name: e.target.value
								}),
								placeholder: "Jane Doe",
								className: "mt-1 h-12 rounded-xl"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "phone",
								className: "text-xs font-bold",
								children: "Phone"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "phone",
								value: form.phone,
								onChange: (e) => setForm({
									...form,
									phone: e.target.value
								}),
								placeholder: "+234 801 234 5678",
								className: "mt-1 h-12 rounded-xl"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "email",
								className: "text-xs font-bold",
								children: "Email"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "email",
								type: "email",
								value: form.email,
								onChange: (e) => setForm({
									...form,
									email: e.target.value
								}),
								placeholder: "jane@example.com",
								className: "mt-1 h-12 rounded-xl"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "address",
								className: "text-xs font-bold",
								children: "Delivery address"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								id: "address",
								value: form.address,
								onChange: (e) => setForm({
									...form,
									address: e.target.value
								}),
								placeholder: "Street, area, city, state",
								className: "mt-1 rounded-xl"
							})] })
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl bg-card p-5 shadow-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-on-surface-variant",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 16 },
								children: "receipt_long"
							}), "Order summary"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 max-h-64 space-y-2 overflow-y-auto pr-1 text-sm font-semibold",
							children: [rows.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 truncate text-on-surface-variant",
									children: [
										r.quantity,
										" × ",
										r.product.name
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "shrink-0 tabular",
									children: formatMoney(r.subtotal)
								})]
							}, r.product.id)), rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-on-surface-variant",
								children: "Cart is empty."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 flex items-center justify-between border-t border-outline-variant pt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-extrabold",
								children: "Total"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-data text-xl font-extrabold tabular",
								children: formatMoney(total)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							disabled: submitting,
							onClick: submit,
							className: "mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-extrabold text-primary-foreground shadow-gold transition active:scale-[0.98] disabled:opacity-60",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 20 },
								children: "credit_card"
							}), submitting ? "Processing…" : `Pay ${formatMoney(total)} with Paystack`]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex items-center justify-center gap-1 text-[11px] font-semibold text-on-surface-variant",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 13 },
								children: "lock"
							}), " Secure payment via Paystack"]
						})
					]
				})]
			})
		]
	}) });
}
//#endregion
export { CheckoutPage as component };
