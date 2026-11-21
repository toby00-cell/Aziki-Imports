import { r as require_jsx_runtime } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { i as useParams } from "./lazyRouteComponent-C_ZdZ8GT.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { a as formatMoney, i as formatDate, n as FULFILLMENT_LABEL, r as api, t as FULFILLMENT_FLOW, u as nameOf } from "./api-u5osHFtK.js";
import { b as useQueryClient, i as OrderStatusBadge, o as toast } from "./router-BoFB7gWr.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowLeft = createLucideIcon("arrow-left", [["path", {
	d: "m12 19-7-7 7-7",
	key: "1l729n"
}], ["path", {
	d: "M19 12H5",
	key: "x3x0zl"
}]]);
//#endregion
//#region src/routes/admin.orders.$id.tsx?tsr-split=component
var import_jsx_runtime = require_jsx_runtime();
function OrderDetailPage() {
	const { id } = useParams({ from: "/admin/orders/$id" });
	const qc = useQueryClient();
	const { data: order, isLoading, error } = useQuery({
		queryKey: ["order", id],
		queryFn: () => api.getOrder(id)
	});
	async function setStatus(status) {
		try {
			await api.updateOrderFulfillment(id, status);
			qc.invalidateQueries();
			toast.success(`Marked as ${FULFILLMENT_LABEL[status]}`);
		} catch (e) {
			toast.error(e.message);
		}
	}
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		title: "Order",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "p-12 text-center text-sm text-muted-foreground",
			children: "Loading…"
		})
	});
	if (error || !order) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		title: "Order",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive",
			children: "Order not found."
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: `Order #${order.id.toUpperCase()}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/admin/orders",
			className: "mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), " All orders"]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-6 lg:grid-cols-[1fr_320px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border bg-card p-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-4 flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "text-lg font-semibold",
							children: ["#", order.id.toUpperCase()]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs text-muted-foreground",
							children: formatDate(order.date)
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrderStatusBadge, { status: order.fulfillmentStatus })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y",
						children: order.items.map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between py-3 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								i.quantity,
								"× ",
								nameOf.product(i.productId)
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-medium",
								children: formatMoney(i.price * i.quantity)
							})]
						}, i.productId))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex justify-between border-t pt-4 text-base font-bold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatMoney(order.total) })]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border bg-card p-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-xs font-semibold uppercase tracking-wider text-muted-foreground",
						children: "Customer"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 space-y-1 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-medium",
								children: order.customerName
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-muted-foreground",
								children: order.phone
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-muted-foreground",
								children: order.email
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "pt-2 text-muted-foreground",
								children: order.address
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border bg-card p-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-xs font-semibold uppercase tracking-wider text-muted-foreground",
						children: "Update status"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 flex flex-wrap gap-2",
						children: FULFILLMENT_FLOW.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: s === order.fulfillmentStatus ? "default" : "outline",
							onClick: () => setStatus(s),
							children: FULFILLMENT_LABEL[s]
						}, s))
					})]
				})]
			})]
		})]
	});
}
//#endregion
export { OrderDetailPage as component };
