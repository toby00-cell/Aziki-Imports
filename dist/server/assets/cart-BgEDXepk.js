import { r as require_jsx_runtime } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { a as formatMoney, r as api } from "./api-u5osHFtK.js";
import { n as cart, r as useCart, t as ShopLayout } from "./shop-layout-DpA7xCY7.js";
//#region src/routes/cart.tsx?tsr-split=component
var import_jsx_runtime = require_jsx_runtime();
function CartPage() {
	const items = useCart();
	const { data: products = [], isLoading } = useQuery({
		queryKey: ["products"],
		queryFn: api.listProducts
	});
	const navigate = useNavigate();
	const rows = items.map((i) => {
		const p = products.find((x) => x.id === i.productId);
		return p ? {
			product: p,
			quantity: i.quantity,
			subtotal: p.price * i.quantity
		} : null;
	}).filter(Boolean);
	const total = rows.reduce((s, r) => s + r.subtotal, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "py-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-extrabold tracking-tight text-foreground",
				children: "Your cart"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-xs font-semibold text-on-surface-variant",
				children: [
					rows.length,
					" item",
					rows.length === 1 ? "" : "s",
					" ready for checkout"
				]
			}),
			isLoading && items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 space-y-3",
				children: Array.from({ length: 2 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "skeleton h-24 rounded-xl" }, i))
			}),
			!isLoading && rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 rounded-xl bg-card py-14 text-center shadow-soft",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-on-surface-variant",
						style: { fontSize: 40 },
						children: "shopping_cart_off"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 text-sm font-bold text-foreground",
						children: "Your cart is empty"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1 text-xs text-on-surface-variant",
						children: "Browse the catalog and add some gear."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "mt-5 inline-block rounded-full bg-primary px-6 py-3 text-xs font-extrabold text-primary-foreground shadow-gold",
						children: "Start shopping"
					})
				]
			}),
			rows.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 space-y-3",
				children: rows.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-3 rounded-xl bg-card p-3 shadow-soft",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: r.product.image,
						alt: r.product.name,
						className: "h-20 w-20 shrink-0 rounded-lg object-cover"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "truncate text-sm font-extrabold text-foreground",
									children: r.product.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-0.5 text-[11px] font-semibold text-on-surface-variant",
									children: [
										formatMoney(r.product.price),
										" / ",
										r.product.unit
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "grid h-9 w-9 shrink-0 place-items-center rounded-full text-on-surface-variant transition hover:bg-surface-container hover:text-destructive",
								onClick: () => cart.remove(r.product.id),
								"aria-label": "Remove",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined",
									style: { fontSize: 20 },
									children: "delete"
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1 rounded-full bg-surface-container p-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "grid h-8 w-8 place-items-center rounded-full bg-card shadow-soft active:scale-95",
										onClick: () => cart.setQty(r.product.id, r.quantity - 1),
										"aria-label": "Decrease",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined",
											style: { fontSize: 18 },
											children: "remove"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-7 text-center font-data text-sm font-extrabold tabular",
										children: r.quantity
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "grid h-8 w-8 place-items-center rounded-full bg-card shadow-soft active:scale-95",
										onClick: () => cart.setQty(r.product.id, r.quantity + 1),
										"aria-label": "Increase",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined",
											style: { fontSize: 18 },
											children: "add"
										})
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-data text-base font-extrabold tabular text-foreground",
								children: formatMoney(r.subtotal)
							})]
						})]
					})]
				}, r.product.id))
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 rounded-xl bg-card p-5 shadow-card",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-[10px] font-extrabold uppercase tracking-[0.16em] text-on-surface-variant",
						children: "Order summary"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 space-y-2 text-sm font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-on-surface-variant",
								children: "Subtotal"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular",
								children: formatMoney(total)
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-on-surface-variant",
								children: "Delivery"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-on-surface-variant",
								children: "At checkout"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex items-center justify-between border-t border-outline-variant pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-extrabold",
							children: "Total"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-data text-xl font-extrabold tabular",
							children: formatMoney(total)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => navigate({ to: "/checkout" }),
						className: "mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-extrabold text-primary-foreground shadow-gold transition active:scale-[0.98]",
						children: ["Checkout", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined",
							style: { fontSize: 20 },
							children: "arrow_forward"
						})]
					})
				]
			})] })
		]
	}) });
}
//#endregion
export { CartPage as component };
