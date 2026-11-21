import { r as require_jsx_runtime } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { a as formatMoney, o as getCurrentUser, r as api } from "./api-u5osHFtK.js";
import { n as Route } from "./router-BoFB7gWr.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { t as MapPin } from "./map-pin-CRAocv4S.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronLeft = createLucideIcon("chevron-left", [["path", {
	d: "m15 18-6-6 6-6",
	key: "1wnfg3"
}]]);
//#endregion
//#region src/routes/admin.warehouses.$id.tsx?tsr-split=component
var import_jsx_runtime = require_jsx_runtime();
function WarehouseDetail() {
	const { id } = Route.useParams();
	const { data: warehouse } = useQuery({
		queryKey: ["warehouse", id],
		queryFn: () => api.getWarehouse(id)
	});
	const { data: rows = [] } = useQuery({
		queryKey: ["warehouseInv", id],
		queryFn: () => api.warehouseInventory(id)
	});
	const isOwner = getCurrentUser()?.role === "OWNER_ADMIN";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: warehouse?.name || "Warehouse",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/admin/warehouses",
				className: "inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-4 w-4" }), " All warehouses"]
			}),
			warehouse && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex items-center gap-2 text-sm text-muted-foreground",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-4 w-4" }),
					" ",
					warehouse.location
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 overflow-hidden rounded-xl border bg-card",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `hidden gap-3 border-b bg-muted/50 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:grid ${isOwner ? "grid-cols-[minmax(0,2fr)_1fr_1fr_1fr]" : "grid-cols-[minmax(0,2fr)_1fr_1fr]"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "Product" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "Unit" }),
						isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "Price" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-right",
							children: "On hand"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "divide-y",
					children: [rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "p-6 text-center text-sm text-muted-foreground",
						children: "No stock in this warehouse."
					}), rows.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: `grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-3 text-sm ${isOwner ? "sm:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr]" : "sm:grid-cols-[minmax(0,2fr)_1fr_1fr]"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "truncate font-medium",
									children: r.product.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs text-muted-foreground sm:hidden",
									children: [r.product.unit, isOwner ? ` · ${formatMoney(r.product.price)}` : ""]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hidden text-muted-foreground sm:block",
								children: r.product.unit
							}),
							isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hidden sm:block",
								children: formatMoney(r.product.price)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-right font-bold",
								children: r.quantity.toLocaleString()
							})
						]
					}, r.product.id))]
				})]
			})
		]
	});
}
//#endregion
export { WarehouseDetail as component };
