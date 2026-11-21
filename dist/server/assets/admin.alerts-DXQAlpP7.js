import { r as require_jsx_runtime } from "./useRouter-B7DIpJ03.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { f as relTime, r as api, u as nameOf } from "./api-u5osHFtK.js";
import { b as useQueryClient, o as toast } from "./router-BoFB7gWr.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { t as TriangleAlert } from "./triangle-alert-Bg7EpV9t.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CheckCheck = createLucideIcon("check-check", [["path", {
	d: "M18 6 7 17l-5-5",
	key: "116fxf"
}], ["path", {
	d: "m22 10-7.5 7.5L13 16",
	key: "ke71qq"
}]]);
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var PackageMinus = createLucideIcon("package-minus", [
	["path", {
		d: "M16 16h6",
		key: "100bgy"
	}],
	["path", {
		d: "M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14",
		key: "e7tb2h"
	}],
	["path", {
		d: "m7.5 4.27 9 5.15",
		key: "1c824w"
	}],
	["polyline", {
		points: "3.29 7 12 12 20.71 7",
		key: "ousv84"
	}],
	["line", {
		x1: "12",
		x2: "12",
		y1: "22",
		y2: "12",
		key: "a4e8g8"
	}]
]);
//#endregion
//#region src/routes/admin.alerts.tsx?tsr-split=component
var import_jsx_runtime = require_jsx_runtime();
function AlertsPage() {
	const qc = useQueryClient();
	const { data: alerts = [] } = useQuery({
		queryKey: ["alerts"],
		queryFn: api.listAlerts
	});
	async function markReviewed(id) {
		await api.markAlertReviewed(id);
		qc.invalidateQueries({ queryKey: ["alerts"] });
		toast.success("Marked as reviewed");
	}
	const active = alerts.filter((a) => !a.reviewed);
	const reviewed = alerts.filter((a) => a.reviewed);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "Alerts",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-4 text-sm text-muted-foreground",
				children: "Low stock and unusual withdrawals flagged for review."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
				className: "mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
				children: [
					"Needs review (",
					active.length,
					")"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [active.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground",
					children: "All clear."
				}), active.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertRow, {
					a,
					onReview: markReviewed
				}, a.id))]
			}),
			reviewed.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-8 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
				children: "Reviewed"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2 opacity-70",
				children: reviewed.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertRow, { a }, a.id))
			})] })
		]
	});
}
function AlertRow({ a, onReview }) {
	const Icon = a.type === "LOW_STOCK" ? PackageMinus : TriangleAlert;
	const color = a.type === "LOW_STOCK" ? "bg-warn/15 text-warn-foreground" : "bg-destructive/15 text-destructive";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-3 sm:p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `grid h-10 w-10 place-items-center rounded-full ${color}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "truncate text-sm font-semibold",
					children: a.message
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-xs text-muted-foreground",
					children: [
						a.warehouseId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [nameOf.warehouse(a.warehouseId), " · "] }),
						a.productId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [nameOf.product(a.productId), " · "] }),
						relTime(a.timestamp)
					]
				})]
			}),
			!a.reviewed && onReview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => onReview(a.id),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: "mr-1 h-4 w-4" }), " Reviewed"]
			})
		]
	});
}
//#endregion
export { AlertsPage as component };
