import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { o as getCurrentUser, r as api } from "./api-u5osHFtK.js";
import { b as useQueryClient, o as toast } from "./router-BoFB7gWr.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as Label } from "./label-Cu0-nJIx.js";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-CcWqg8pM.js";
import { t as Plus } from "./plus-C8S9t6nB.js";
import { t as Trash2 } from "./trash-2-Dpd_x21J.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
//#region src/routes/admin.imports.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ImportsPage() {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const { data: products = [] } = useQuery({
		queryKey: ["products"],
		queryFn: api.listProducts
	});
	const { data: warehouses = [] } = useQuery({
		queryKey: ["warehouses"],
		queryFn: api.listWarehouses
	});
	const [date, setDate] = (0, import_react.useState)(() => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
	const [supplierRef, setSupplierRef] = (0, import_react.useState)("");
	const [rows, setRows] = (0, import_react.useState)([{
		productId: "",
		warehouseId: "",
		quantity: 0
	}]);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const user = getCurrentUser();
	(0, import_react.useEffect)(() => {
		if (user && user.role !== "OWNER_ADMIN") {
			toast.error("Owner only");
			navigate({ to: "/admin" });
		}
	}, [user, navigate]);
	function update(i, patch) {
		setRows(rows.map((r, idx) => idx === i ? {
			...r,
			...patch
		} : r));
	}
	function addRow() {
		setRows([...rows, {
			productId: "",
			warehouseId: "",
			quantity: 0
		}]);
	}
	function removeRow(i) {
		setRows(rows.filter((_, idx) => idx !== i));
	}
	const totalUnits = rows.reduce((s, r) => s + (Number(r.quantity) || 0), 0);
	async function submit() {
		if (!supplierRef.trim()) {
			toast.error("Enter a supplier reference");
			return;
		}
		if (rows.some((r) => !r.productId || !r.warehouseId || r.quantity <= 0)) {
			toast.error("Complete every row");
			return;
		}
		setSubmitting(true);
		try {
			await api.recordImport(supplierRef.trim(), rows, user.id);
			qc.invalidateQueries();
			toast.success(`Shipment ${supplierRef} recorded`);
			navigate({ to: "/admin/transactions" });
		} finally {
			setSubmitting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "Record import",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-6 text-sm text-on-surface-variant",
			children: "Log a new shipment and split its contents across your warehouses."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-7",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "section-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						style: { fontSize: 18 },
						children: "local_shipping"
					}), "Shipment details"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 sm:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, {
						className: "flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-on-surface-variant",
							style: { fontSize: 16 },
							children: "event"
						}), " Date"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						type: "date",
						value: date,
						onChange: (e) => setDate(e.target.value),
						className: "mt-1.5 h-11"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, {
						className: "flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-on-surface-variant",
							style: { fontSize: 16 },
							children: "tag"
						}), " Supplier reference"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: supplierRef,
						onChange: (e) => setSupplierRef(e.target.value),
						placeholder: "SUP-2409",
						className: "mt-1.5 h-11"
					})] })]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "section-header",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined",
							style: { fontSize: 18 },
							children: "inventory_2"
						}), "Warehouse allocations"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: rows.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "row-in grid gap-2 rounded-lg border bg-surface-container-low/60 p-3 sm:grid-cols-[1fr_1fr_120px_auto] sm:items-end",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
									className: "text-xs",
									children: "Product"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
									value: r.productId,
									onValueChange: (v) => update(i, { productId: v }),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
										className: "h-11",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Choose product" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: products.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
										value: p.id,
										children: p.name
									}, p.id)) })]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
									className: "text-xs",
									children: "Warehouse"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
									value: r.warehouseId,
									onValueChange: (v) => update(i, { warehouseId: v }),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
										className: "h-11",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Choose warehouse" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: warehouses.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
										value: w.id,
										children: w.name
									}, w.id)) })]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
									className: "text-xs",
									children: "Quantity"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									min: 1,
									value: r.quantity || "",
									onChange: (e) => update(i, { quantity: Number(e.target.value) }),
									className: "h-11 tabular"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									size: "icon",
									onClick: () => removeRow(i),
									disabled: rows.length === 1,
									className: "justify-self-end text-muted-foreground hover:text-destructive",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-4 w-4" })
								})
							]
						}, i))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						onClick: addRow,
						className: "mt-3 h-10",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "mr-1 h-4 w-4" }), " Add another row"]
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "flex flex-wrap items-center justify-between gap-4 rounded-lg bg-surface-container-low/60 p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant",
						children: "Total to import"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hero-num",
						style: { fontSize: 32 },
						children: [
							totalUnits.toLocaleString(),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-medium text-on-surface-variant",
								children: "units"
							})
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: submit,
						disabled: submitting,
						className: "h-12 bg-accent px-8 text-base font-semibold text-accent-foreground shadow-md transition hover:opacity-90 hover:shadow-lg",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined mr-2",
							style: { fontSize: 20 },
							children: "check_circle"
						}), submitting ? "Saving…" : "Save shipment"]
					})]
				})
			]
		})]
	});
}
//#endregion
export { ImportsPage as component };
