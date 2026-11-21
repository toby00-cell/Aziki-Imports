import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { a as formatMoney, r as api } from "./api-u5osHFtK.js";
import { o as toast, r as Route } from "./router-BoFB7gWr.js";
import { n as cart, t as ShopLayout } from "./shop-layout-DpA7xCY7.js";
//#region src/routes/product.$id.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ProductDetail() {
	const { id } = Route.useParams();
	const { data: product, isLoading, error } = useQuery({
		queryKey: ["product", id],
		queryFn: () => api.getProduct(id)
	});
	const { data: status } = useQuery({
		queryKey: ["stockStatus", id],
		queryFn: () => api.publicStockStatus(id)
	});
	const [qty, setQty] = (0, import_react.useState)(1);
	const navigate = useNavigate();
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4 py-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "skeleton aspect-square rounded-xl" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "skeleton h-6 w-2/3 rounded-full" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "skeleton h-4 w-1/3 rounded-full" })
		]
	}) });
	if (error || !product) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-10 rounded-xl bg-card py-14 text-center shadow-soft",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "material-symbols-outlined text-on-surface-variant",
				style: { fontSize: 40 },
				children: "search_off"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2 text-sm font-bold text-foreground",
				children: "Product not found"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => navigate({ to: "/" }),
				className: "mt-4 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-gold",
				children: "Back to shop"
			})
		]
	}) });
	const stockLabel = status === "OUT" ? "Out of stock" : status === "LOW" ? "Low stock" : "In stock";
	const chipClass = status === "OUT" ? "chip-danger" : status === "LOW" ? "chip-warn" : "chip-success";
	const outOfStock = status === "OUT";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "py-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-hidden rounded-xl bg-card shadow-card",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: product.image,
					alt: product.name,
					className: "aspect-square w-full object-cover"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "chip chip-neutral",
							children: product.category
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `chip ${chipClass}`,
							children: stockLabel
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight text-foreground",
						children: product.name
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 font-data text-2xl font-extrabold tabular text-foreground",
						children: formatMoney(product.price)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm leading-relaxed text-on-surface-variant",
						children: product.description
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex items-center justify-between rounded-xl bg-card p-4 shadow-soft",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-[10px] font-extrabold uppercase tracking-[0.14em] text-on-surface-variant",
					children: "Quantity"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-xs font-semibold text-on-surface-variant",
					children: ["per ", product.unit]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex items-center gap-1 rounded-full bg-surface-container p-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "grid h-10 w-10 place-items-center rounded-full bg-card text-foreground shadow-soft active:scale-95",
							onClick: () => setQty(Math.max(1, qty - 1)),
							"aria-label": "Decrease",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 20 },
								children: "remove"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-10 text-center font-data text-base font-extrabold tabular",
							children: qty
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "grid h-10 w-10 place-items-center rounded-full bg-card text-foreground shadow-soft active:scale-95",
							onClick: () => setQty(qty + 1),
							"aria-label": "Increase",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 20 },
								children: "add"
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 flex flex-col gap-3 pb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					disabled: outOfStock,
					onClick: () => {
						cart.add(product.id, qty);
						toast.success(`Added ${qty} × ${product.name} to cart`);
					},
					className: `flex min-h-12 items-center justify-center gap-2 rounded-full text-sm font-extrabold transition active:scale-[0.98] ${outOfStock ? "cursor-not-allowed bg-surface-container-high text-on-surface-variant" : "bg-primary text-primary-foreground shadow-gold"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						style: { fontSize: 20 },
						children: "add_shopping_cart"
					}), outOfStock ? "Out of stock" : "Add to cart"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					disabled: outOfStock,
					onClick: () => {
						cart.add(product.id, qty);
						navigate({ to: "/cart" });
					},
					className: "min-h-12 rounded-full border border-outline-variant bg-card text-sm font-extrabold text-foreground transition active:scale-[0.98] disabled:opacity-50",
					children: "Buy now"
				})]
			})
		]
	}) });
}
//#endregion
export { ProductDetail as component };
