import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { i as formatDate, o as getCurrentUser, r as api, u as nameOf } from "./api-u5osHFtK.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-CcWqg8pM.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CXvru-0z.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Search = createLucideIcon("search", [["path", {
	d: "m21 21-4.34-4.34",
	key: "14j7rj"
}], ["circle", {
	cx: "11",
	cy: "11",
	r: "8",
	key: "4ej97u"
}]]);
//#endregion
//#region src/routes/admin.transactions.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var SOURCE_LABEL = {
	MANUAL: "Manual",
	IMPORT: "Import",
	ONLINE_ORDER: "Online order",
	STAFF_REQUEST: "Staff Request — Approved"
};
var SOURCE_CHIP = {
	MANUAL: "chip chip-neutral",
	IMPORT: "chip chip-primary",
	ONLINE_ORDER: "chip chip-info",
	STAFF_REQUEST: "chip chip-warn"
};
function TransactionsPage() {
	const { data: transactions = [], isLoading, error } = useQuery({
		queryKey: ["allTx"],
		queryFn: api.allTransactions
	});
	const { data: allWarehouses = [] } = useQuery({
		queryKey: ["warehouses"],
		queryFn: api.listWarehouses
	});
	const { data: products = [] } = useQuery({
		queryKey: ["products"],
		queryFn: api.listProducts
	});
	const user = getCurrentUser();
	const visibleWarehouseIds = user?.role === "STAFF" ? user.warehouseIds : null;
	const warehouses = (0, import_react.useMemo)(() => visibleWarehouseIds ? allWarehouses.filter((w) => visibleWarehouseIds.includes(w.id)) : allWarehouses, [allWarehouses, visibleWarehouseIds]);
	const [wh, setWh] = (0, import_react.useState)("ALL");
	const [pr, setPr] = (0, import_react.useState)("ALL");
	const [q, setQ] = (0, import_react.useState)("");
	const [from, setFrom] = (0, import_react.useState)("");
	const [to, setTo] = (0, import_react.useState)("");
	const [preview, setPreview] = (0, import_react.useState)(null);
	const filtered = (0, import_react.useMemo)(() => transactions.filter((t) => {
		if (visibleWarehouseIds && !visibleWarehouseIds.includes(t.warehouseId)) return false;
		if (wh !== "ALL" && t.warehouseId !== wh) return false;
		if (pr !== "ALL" && t.productId !== pr) return false;
		if (q && !(t.reason.toLowerCase().includes(q.toLowerCase()) || nameOf.product(t.productId).toLowerCase().includes(q.toLowerCase()))) return false;
		if (from && t.date < from) return false;
		if (to && t.date > to + "T23:59:59") return false;
		return true;
	}), [
		transactions,
		visibleWarehouseIds,
		wh,
		pr,
		q,
		from,
		to
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "Transaction history",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-4 text-sm text-muted-foreground",
				children: "Read-only audit trail. Records cannot be edited or deleted."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 grid gap-2 rounded-xl border bg-card p-3 sm:grid-cols-2 lg:grid-cols-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 rounded-md border bg-background px-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: q,
							onChange: (e) => setQ(e.target.value),
							placeholder: "Search reason / product",
							className: "border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: wh,
						onValueChange: setWh,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Warehouse" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
							value: "ALL",
							children: "All warehouses"
						}), warehouses.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
							value: w.id,
							children: w.name
						}, w.id))] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: pr,
						onValueChange: setPr,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Product" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
							value: "ALL",
							children: "All products"
						}), products.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
							value: p.id,
							children: p.name
						}, p.id))] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						type: "date",
						value: from,
						onChange: (e) => setFrom(e.target.value)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						type: "date",
						value: to,
						onChange: (e) => setTo(e.target.value)
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-hidden rounded-xl border bg-card shadow-sm",
				children: isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2 p-4",
					children: Array.from({ length: 6 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "skeleton h-10 w-full" }, i))
				}) : error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-6 text-center text-sm text-destructive",
					children: "Could not load transactions."
				}) : filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyTx, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "data-table min-w-[900px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Direction" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Date" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Warehouse" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Product" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "num",
								children: "Qty"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Source" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Reason" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "By" })
						] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: filtered.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "row-in",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: t.direction === "IN" ? "chip chip-success" : "chip chip-danger",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined",
										style: { fontSize: 14 },
										children: t.direction === "IN" ? "south_west" : "north_east"
									}), t.direction]
								}) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "whitespace-nowrap text-xs text-on-surface-variant",
									children: formatDate(t.date)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "font-medium",
									children: nameOf.warehouse(t.warehouseId)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: nameOf.product(t.productId) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "num font-semibold",
									children: t.quantity.toLocaleString()
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: SOURCE_CHIP[t.source] || "chip chip-neutral",
									children: SOURCE_LABEL[t.source] || t.source
								}) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "min-w-[220px] text-on-surface-variant",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "truncate",
										children: t.reason
									}), t.source === "STAFF_REQUEST" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-1 flex items-center gap-2 text-[11px] text-foreground/70",
										children: [t.receiptImage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setPreview(t.receiptImage),
											className: "overflow-hidden rounded ring-1 ring-outline-variant transition hover:opacity-80",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: t.receiptImage,
												alt: "Receipt",
												className: "h-10 w-10 object-cover"
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"Staff: ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: nameOf.user(t.requestedBy || null) }),
											" · Approved by ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: nameOf.user(t.approvedBy || null) })
										] })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "whitespace-nowrap text-xs text-on-surface-variant",
									children: nameOf.user(t.recordedBy)
								})
							]
						}, t.id)) })]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: !!preview,
				onOpenChange: (o) => !o && setPreview(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "max-w-2xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Receipt photo" }) }), preview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: preview,
						alt: "Receipt",
						className: "max-h-[70vh] w-full rounded-lg object-contain"
					})]
				})
			})
		]
	});
}
function EmptyTx() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid place-items-center gap-3 p-12 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "empty-halo",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "material-symbols-outlined",
					style: { fontSize: 36 },
					children: "receipt_long"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-base font-semibold text-foreground",
				children: "No transactions yet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-sm text-sm text-on-surface-variant",
				children: "Recorded imports, withdrawals and online orders will appear here as a permanent audit trail."
			})
		]
	});
}
//#endregion
export { TransactionsPage as component };
