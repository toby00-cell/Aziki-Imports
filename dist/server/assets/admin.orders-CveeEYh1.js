import { r as require_jsx_runtime } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { a as formatMoney, i as formatDate, n as FULFILLMENT_LABEL, r as api, t as FULFILLMENT_FLOW, u as nameOf } from "./api-u5osHFtK.js";
import { b as useQueryClient, o as toast } from "./router-BoFB7gWr.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-CcWqg8pM.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ShoppingBag = createLucideIcon("shopping-bag", [
	["path", {
		d: "M16 10a4 4 0 0 1-8 0",
		key: "1ltviw"
	}],
	["path", {
		d: "M3.103 6.034h17.794",
		key: "awc11p"
	}],
	["path", {
		d: "M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z",
		key: "o988cm"
	}]
]);
//#endregion
//#region src/routes/admin.orders.tsx?tsr-split=component
var import_jsx_runtime = require_jsx_runtime();
function statusBadgeClass(s) {
	switch (s) {
		case "PAID": return "chip chip-primary";
		case "PREPARING": return "chip chip-warn";
		case "READY": return "chip chip-info";
		case "COMPLETED": return "chip chip-success";
	}
}
function OrderStatusBadge({ status }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: statusBadgeClass(status),
		children: FULFILLMENT_LABEL[status]
	});
}
function OrdersPage() {
	const qc = useQueryClient();
	const { data: orders = [], isLoading, error } = useQuery({
		queryKey: ["orders"],
		queryFn: api.listOrders
	});
	async function updateStatus(id, status) {
		try {
			await api.updateOrderFulfillment(id, status);
			qc.invalidateQueries({ queryKey: ["orders"] });
			toast.success(`Marked as ${FULFILLMENT_LABEL[status]}`);
		} catch (e) {
			toast.error(e.message);
		}
	}
	if (error) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		title: "Orders",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive",
			children: "Could not load orders. Please refresh."
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "Orders",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 flex items-center gap-2 text-sm text-muted-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, { className: "h-4 w-4" }), " Move each paid order through the fulfillment flow."]
		}), isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2",
			children: Array.from({ length: 3 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "skeleton h-24 w-full rounded-xl" }, i))
		}) : orders.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid place-items-center gap-3 rounded-xl border bg-card p-12 text-center shadow-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "empty-halo",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						style: { fontSize: 36 },
						children: "shopping_bag"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-base font-semibold text-foreground",
					children: "No orders yet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "max-w-xs text-sm text-on-surface-variant",
					children: "Once customers check out on the storefront, their orders will appear here for you to fulfill."
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-3",
			children: orders.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "row-in rounded-xl border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/admin/orders/$id",
								params: { id: o.id },
								className: "font-semibold hover:underline",
								children: ["#", o.id.toUpperCase()]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrderStatusBadge, { status: o.fulfillmentStatus })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-1 text-xs text-muted-foreground",
							children: [
								formatDate(o.date),
								" · ",
								o.customerName,
								" · ",
								o.phone
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 text-sm",
							children: o.items.map((i) => `${i.quantity}× ${nameOf.product(i.productId)}`).join(", ")
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted-foreground",
								children: "Total"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-lg font-bold",
								children: formatMoney(o.total)
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: o.fulfillmentStatus,
							onValueChange: (v) => updateStatus(o.id, v),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
								className: "w-[220px]",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: FULFILLMENT_FLOW.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
								value: s,
								children: FULFILLMENT_LABEL[s]
							}, s)) })]
						})]
					})]
				})
			}, o.id))
		})]
	});
}
//#endregion
export { OrderStatusBadge, OrdersPage as component };
