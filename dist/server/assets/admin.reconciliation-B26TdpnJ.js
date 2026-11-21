import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { i as formatDate, o as getCurrentUser, r as api, u as nameOf } from "./api-u5osHFtK.js";
import { b as useQueryClient, o as toast } from "./router-BoFB7gWr.js";
import { t as cn } from "./utils-BgyBagvU.js";
import { t as cva } from "./dist-el02dvrt.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as Label } from "./label-Cu0-nJIx.js";
import { t as Textarea } from "./textarea-DvbS4LXT.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-CcWqg8pM.js";
import { t as CircleCheck } from "./circle-check-ByqvBFO2.js";
import { t as TriangleAlert } from "./triangle-alert-Bg7EpV9t.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ClipboardCheck = createLucideIcon("clipboard-check", [
	["rect", {
		width: "8",
		height: "4",
		x: "8",
		y: "2",
		rx: "1",
		ry: "1",
		key: "tgr4d6"
	}],
	["path", {
		d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",
		key: "116196"
	}],
	["path", {
		d: "m9 14 2 2 4-4",
		key: "df797q"
	}]
]);
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ScrollText = createLucideIcon("scroll-text", [
	["path", {
		d: "M15 12h-5",
		key: "r7krc0"
	}],
	["path", {
		d: "M15 8h-5",
		key: "1khuty"
	}],
	["path", {
		d: "M19 17V5a2 2 0 0 0-2-2H4",
		key: "zz82l3"
	}],
	["path", {
		d: "M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3",
		key: "1ph1d7"
	}]
]);
//#endregion
//#region src/components/ui/badge.tsx
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var badgeVariants = cva("inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", {
	variants: { variant: {
		default: "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
		secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
		destructive: "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
		outline: "text-foreground"
	} },
	defaultVariants: { variant: "default" }
});
function Badge({ className, variant, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn(badgeVariants({ variant }), className),
		...props
	});
}
//#endregion
//#region src/routes/admin.reconciliation.tsx?tsr-split=component
function ReconciliationPage() {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const user = getCurrentUser();
	(0, import_react.useEffect)(() => {
		if (user && user.role !== "OWNER_ADMIN") {
			toast.error("Owner only");
			navigate({ to: "/admin" });
		}
	}, [user, navigate]);
	const { data: warehouses = [], isLoading: whLoading, error: whError } = useQuery({
		queryKey: ["warehouses"],
		queryFn: api.listWarehouses
	});
	const { data: history = [], isLoading: hLoading } = useQuery({
		queryKey: ["reconciliations"],
		queryFn: api.listReconciliations
	});
	const [warehouseId, setWarehouseId] = (0, import_react.useState)("");
	const [productId, setProductId] = (0, import_react.useState)("");
	const [counted, setCounted] = (0, import_react.useState)("");
	const [note, setNote] = (0, import_react.useState)("");
	const [result, setResult] = (0, import_react.useState)(null);
	const { data: invRows = [] } = useQuery({
		queryKey: ["warehouseInv", warehouseId],
		queryFn: () => warehouseId ? api.warehouseInventory(warehouseId) : Promise.resolve([]),
		enabled: !!warehouseId
	});
	const availableProducts = (0, import_react.useMemo)(() => invRows, [invRows]);
	const { data: systemQty = 0 } = useQuery({
		queryKey: [
			"stock",
			warehouseId,
			productId
		],
		queryFn: () => api.currentStock(warehouseId, productId),
		enabled: !!warehouseId && !!productId
	});
	async function submit() {
		if (!warehouseId || !productId || counted === "") {
			toast.error("Fill every field");
			return;
		}
		if (Number(counted) < 0) {
			toast.error("Count cannot be negative");
			return;
		}
		try {
			const rec = await api.recordReconciliation(warehouseId, productId, Number(counted), note.trim(), user.id);
			setResult({
				system: rec.systemQty,
				counted: rec.countedQty,
				variance: rec.variance,
				product: nameOf.product(rec.productId)
			});
			setCounted("");
			setNote("");
			qc.invalidateQueries();
			toast.success("Reconciliation saved");
		} catch (e) {
			toast.error(e.message);
		}
	}
	if (whError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		title: "Reconciliation",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive",
			children: "Could not load warehouses."
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "Stock reconciliation",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 flex items-center gap-2 text-sm text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardCheck, { className: "h-4 w-4" }), " Match the system's count against what's physically on your shelves."]
			}),
			whLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid place-items-center rounded-xl border bg-card p-12 text-sm text-muted-foreground",
				children: "Loading…"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4 rounded-xl border bg-card p-4 sm:p-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Warehouse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: warehouseId,
							onValueChange: (v) => {
								setWarehouseId(v);
								setProductId("");
								setResult(null);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Choose warehouse" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: warehouses.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
								value: w.id,
								children: w.name
							}, w.id)) })]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Product" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: productId,
							onValueChange: (v) => {
								setProductId(v);
								setResult(null);
							},
							disabled: !warehouseId,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: warehouseId ? "Choose product" : "Pick a warehouse first" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [availableProducts.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
								value: r.product.id,
								children: r.product.name
							}, r.product.id)), availableProducts.length === 0 && warehouseId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-2 text-xs text-muted-foreground",
								children: "No stock tracked here yet."
							})] })]
						})] })]
					}),
					productId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-muted p-3 text-sm",
						children: [
							"System says: ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold",
								children: systemQty.toLocaleString()
							}),
							" units on hand"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3 sm:grid-cols-[200px_1fr]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Physical count" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "number",
							min: 0,
							value: counted,
							onChange: (e) => setCounted(e.target.value === "" ? "" : Number(e.target.value)),
							className: "h-12 text-lg"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Note (optional)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							value: note,
							onChange: (e) => setNote(e.target.value),
							placeholder: "Anything relevant — recount plan, suspected cause, etc."
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: submit,
						className: "h-12 w-full text-base sm:w-auto sm:px-8",
						children: "Save reconciliation"
					})
				]
			}),
			result && (result.variance === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5 shrink-0 text-success" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "font-semibold",
					children: [result.product, ": matches"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-muted-foreground",
					children: [
						"System and physical count both show ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
							className: "text-foreground",
							children: result.system.toLocaleString()
						}),
						" units."
					]
				})] })]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-5 w-5 shrink-0 text-destructive" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "font-semibold",
					children: [result.product, ": variance detected"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-muted-foreground",
					children: [
						"System said ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
							className: "text-foreground",
							children: result.system.toLocaleString()
						}),
						", you counted",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
							className: "text-foreground",
							children: result.counted.toLocaleString()
						}),
						" —",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", {
							className: "text-foreground",
							children: [
								Math.abs(result.variance).toLocaleString(),
								" units ",
								result.variance < 0 ? "unaccounted for" : "over"
							]
						}),
						". Stock levels have been adjusted and the change is logged in the audit trail."
					]
				})] })]
			})),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
				className: "mt-8 mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollText, { className: "h-4 w-4" }), " Past reconciliations"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-hidden rounded-xl border bg-card",
				children: hLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-8 text-center text-sm text-muted-foreground",
					children: "Loading history…"
				}) : history.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-8 text-center text-sm text-muted-foreground",
					children: "No reconciliations yet — record your first count above."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "divide-y",
					children: history.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "grid gap-1 p-3 text-sm sm:grid-cols-[140px_1fr_1fr_120px_1fr] sm:items-center sm:gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted-foreground",
								children: formatDate(r.date)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-medium",
								children: nameOf.warehouse(r.warehouseId)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: nameOf.product(r.productId) }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: r.variance === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								className: "bg-success text-success-foreground hover:bg-success",
								children: "Matches"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
								variant: "destructive",
								children: [r.variance > 0 ? "+" : "", r.variance.toLocaleString()]
							}) }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-muted-foreground",
								children: [
									"Sys ",
									r.systemQty.toLocaleString(),
									" · Counted ",
									r.countedQty.toLocaleString(),
									r.note && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-0.5 italic",
										children: [
											"\"",
											r.note,
											"\""
										]
									})
								]
							})
						]
					}, r.id))
				})
			})
		]
	});
}
//#endregion
export { ReconciliationPage as component };
