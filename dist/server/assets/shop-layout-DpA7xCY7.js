import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { t as useRouterState } from "./useRouterState-OLDFPMCk.js";
import { t as cn } from "./utils-BgyBagvU.js";
//#region src/lib/cart.ts
var import_react = /* @__PURE__ */ __toESM(require_react());
var KEY = "import_app_cart";
var EMPTY = [];
var listeners = /* @__PURE__ */ new Set();
function readFromStorage() {
	if (typeof window === "undefined") return EMPTY;
	try {
		return JSON.parse(localStorage.getItem(KEY) || "[]");
	} catch {
		return [];
	}
}
var snapshot = readFromStorage();
function commit(items) {
	snapshot = items;
	if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(items));
	listeners.forEach((l) => l());
}
var cart = {
	get: () => snapshot,
	add(productId, quantity = 1) {
		const items = snapshot.map((i) => ({ ...i }));
		const existing = items.find((i) => i.productId === productId);
		if (existing) existing.quantity += quantity;
		else items.push({
			productId,
			quantity
		});
		commit(items);
	},
	setQty(productId, quantity) {
		commit(snapshot.map((i) => i.productId === productId ? {
			...i,
			quantity
		} : i).filter((i) => i.quantity > 0));
	},
	remove(productId) {
		commit(snapshot.filter((i) => i.productId !== productId));
	},
	clear() {
		commit([]);
	},
	subscribe(fn) {
		listeners.add(fn);
		return () => {
			listeners.delete(fn);
		};
	}
};
function useCart() {
	return (0, import_react.useSyncExternalStore)(cart.subscribe, cart.get, () => EMPTY);
}
//#endregion
//#region src/components/shop-layout.tsx
var import_jsx_runtime = require_jsx_runtime();
var DESKTOP_LINKS = [
	{
		to: "/shop",
		label: "Shop",
		icon: "storefront"
	},
	{
		to: "/cart",
		label: "Cart",
		icon: "shopping_cart"
	},
	{
		to: "/checkout",
		label: "Checkout",
		icon: "credit_card"
	}
];
function ShopLayout({ children }) {
	const count = useCart().reduce((s, i) => s + i.quantity, 0);
	const path = useRouterState({ select: (s) => s.location.pathname });
	const isProduct = path.startsWith("/product/");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-surface",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "app-shell relative min-h-screen pb-28 lg:pb-14",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "blur-bar sticky top-0 z-30 flex h-16 items-center gap-3 px-5 lg:h-20 lg:px-8",
					children: [
						isProduct ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/",
							"aria-label": "Back",
							className: "grid h-11 w-11 shrink-0 place-items-center rounded-full text-foreground transition hover:bg-surface-container active:scale-95",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								children: "arrow_back"
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-gold",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								children: "local_shipping"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/",
							className: "min-w-0 flex-1 truncate text-lg font-extrabold tracking-tight text-foreground lg:flex-none lg:text-xl",
							children: "Aziki Imports"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
							className: "ml-6 hidden flex-1 items-center gap-1 lg:flex",
							children: DESKTOP_LINKS.filter((l) => l.to !== "/cart").map((l) => {
								const active = l.to === "/" ? path === "/" : path.startsWith(l.to);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: l.to,
									className: cn("flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold transition", active ? "bg-primary text-primary-foreground shadow-gold" : "text-on-surface-variant hover:bg-surface-container hover:text-foreground"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined",
										style: { fontSize: 20 },
										children: l.icon
									}), l.label]
								}, l.to);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/cart",
							className: "relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-foreground transition hover:bg-surface-container active:scale-95",
							"aria-label": "Cart",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								children: "shopping_cart"
							}), count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground",
								children: count
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
					className: "px-5 pt-2 lg:px-8 lg:pt-6",
					children
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					className: "fixed bottom-0 left-0 right-0 z-40 pb-3 lg:hidden",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "app-shell px-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center justify-around rounded-2xl border border-outline-variant bg-card/95 px-2 py-2 shadow-card backdrop-blur",
							children: DESKTOP_LINKS.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BottomLink, {
								to: l.to,
								icon: l.icon,
								label: l.label,
								active: l.to === "/" ? path === "/" : path === l.to
							}, l.to))
						})
					})
				})
			]
		})
	});
}
function BottomLink({ to, icon, label, active }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to,
		className: "flex min-w-16 flex-col items-center gap-1 px-1 py-0.5 text-[10px] font-bold text-on-surface-variant",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: cn("grid h-11 w-11 place-items-center rounded-full transition active:scale-95", active ? "bg-primary text-primary-foreground shadow-gold" : "text-on-surface-variant"),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "material-symbols-outlined",
				style: { fontSize: 22 },
				children: icon
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: cn("truncate", active && "text-foreground"),
			children: label
		})]
	});
}
//#endregion
export { cart as n, useCart as r, ShopLayout as t };
