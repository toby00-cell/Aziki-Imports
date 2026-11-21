import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { o as getCurrentUser, r as api } from "./api-u5osHFtK.js";
import { b as useQueryClient, o as toast } from "./router-BoFB7gWr.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as Label } from "./label-Cu0-nJIx.js";
import { t as Textarea } from "./textarea-DvbS4LXT.js";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-CcWqg8pM.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
//#region src/routes/admin.requests.new.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function NewRequestPage() {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const user = getCurrentUser();
	const { data: allWarehouses = [] } = useQuery({
		queryKey: ["warehouses"],
		queryFn: api.listWarehouses
	});
	const warehouses = (0, import_react.useMemo)(() => user?.role === "STAFF" ? allWarehouses.filter((w) => user.warehouseIds.includes(w.id)) : allWarehouses, [allWarehouses, user]);
	const [warehouseId, setWarehouseId] = (0, import_react.useState)("");
	const [productId, setProductId] = (0, import_react.useState)("");
	const [quantity, setQuantity] = (0, import_react.useState)("");
	const [reason, setReason] = (0, import_react.useState)("");
	const [receipt, setReceipt] = (0, import_react.useState)("");
	const [receiptName, setReceiptName] = (0, import_react.useState)("");
	const [submitted, setSubmitted] = (0, import_react.useState)(false);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const { data: invRows = [] } = useQuery({
		queryKey: ["warehouseInv", warehouseId],
		queryFn: () => warehouseId ? api.warehouseInventory(warehouseId) : Promise.resolve([]),
		enabled: !!warehouseId
	});
	(0, import_react.useEffect)(() => {
		if (!user) navigate({ to: "/login" });
	}, [user, navigate]);
	function handleFile(f) {
		if (!f) {
			setReceipt("");
			setReceiptName("");
			return;
		}
		if (!f.type.startsWith("image/")) {
			toast.error("Please upload an image");
			return;
		}
		if (f.size > 5242880) {
			toast.error("Image must be under 5MB");
			return;
		}
		const reader = new FileReader();
		reader.onload = () => {
			setReceipt(String(reader.result));
			setReceiptName(f.name);
		};
		reader.readAsDataURL(f);
	}
	async function submit() {
		if (!user) return;
		if (!warehouseId || !productId || !quantity || !reason.trim()) {
			toast.error("Fill every field");
			return;
		}
		if (!receipt) {
			toast.error("A receipt photo is required");
			return;
		}
		setSubmitting(true);
		try {
			await api.submitWithdrawalRequest({
				warehouseId,
				productId,
				quantity: Number(quantity),
				reason: reason.trim(),
				receiptImage: receipt,
				requestedBy: user.id
			});
			qc.invalidateQueries();
			setSubmitted(true);
		} catch (e) {
			toast.error(e.message);
		} finally {
			setSubmitting(false);
		}
	}
	if (submitted) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		title: "Withdrawal request",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-card rounded-2xl p-8 text-center shadow-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "success-pop mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15 text-success",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						style: { fontSize: 36 },
						children: "check_circle"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 text-xl font-semibold text-foreground",
					children: "Pending owner approval"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-on-surface-variant",
					children: "Your request has been sent. You'll be notified once it's approved or rejected."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => {
							setSubmitted(false);
							setWarehouseId("");
							setProductId("");
							setQuantity("");
							setReason("");
							setReceipt("");
							setReceiptName("");
						},
						children: "Submit another"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => navigate({ to: "/admin/requests" }),
						children: "View my requests"
					})]
				})
			]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "Submit withdrawal request",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-6 text-sm text-on-surface-variant",
			children: "Request approval to take stock out of a warehouse. A receipt photo is required."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-7",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "section-header",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						style: { fontSize: 18 },
						children: "inventory_2"
					}), "What are you withdrawing?"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-on-surface-variant",
								style: { fontSize: 16 },
								children: "warehouse"
							}), " Warehouse"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: warehouseId,
							onValueChange: (v) => {
								setWarehouseId(v);
								setProductId("");
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
								className: "mt-1.5 h-11",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Choose warehouse" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: warehouses.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
								value: w.id,
								children: w.name
							}, w.id)) })]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-on-surface-variant",
								style: { fontSize: 16 },
								children: "category"
							}), " Product"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: productId,
							onValueChange: setProductId,
							disabled: !warehouseId,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
								className: "mt-1.5 h-11",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: warehouseId ? "Choose product" : "Pick a warehouse first" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [invRows.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectItem, {
								value: r.product.id,
								children: [
									r.product.name,
									" (",
									r.quantity.toLocaleString(),
									" on hand)"
								]
							}, r.product.id)), invRows.length === 0 && warehouseId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-2 text-xs text-on-surface-variant",
								children: "No stock in this warehouse."
							})] })]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-on-surface-variant",
								style: { fontSize: 16 },
								children: "tag"
							}), " Quantity"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "number",
							min: 1,
							value: quantity,
							onChange: (e) => setQuantity(e.target.value === "" ? "" : Number(e.target.value)),
							className: "mt-1.5 h-12 text-lg tabular"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-on-surface-variant",
								style: { fontSize: 16 },
								children: "notes"
							}), " Reason"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							value: reason,
							onChange: (e) => setReason(e.target.value),
							placeholder: "Who is receiving it, why, reference number…",
							className: "mt-1.5"
						})] })
					]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "section-header",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined",
							style: { fontSize: 18 },
							children: "photo_camera"
						}),
						"Receipt photo ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-destructive",
							children: "*"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3 sm:flex-row sm:items-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex h-24 min-w-[200px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-outline px-4 text-sm font-semibold text-foreground transition hover:border-accent hover:bg-accent/5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-accent",
								style: { fontSize: 28 },
								children: "add_a_photo"
							}),
							receipt ? "Change photo" : "Upload photo",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "file",
								accept: "image/*",
								capture: "environment",
								className: "hidden",
								onChange: (e) => handleFile(e.target.files?.[0] || null)
							})
						]
					}), receipt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: receipt,
							alt: "Receipt preview",
							className: "h-24 w-24 rounded-md object-cover ring-1 ring-outline-variant"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-on-surface-variant",
							children: receiptName
						})]
					})]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "flex flex-wrap items-center justify-end gap-3 border-t border-outline-variant pt-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						onClick: () => navigate({ to: "/admin/requests" }),
						className: "h-12",
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: submit,
						disabled: submitting,
						className: "h-12 bg-accent px-8 text-base font-semibold text-accent-foreground shadow-md transition hover:opacity-90 hover:shadow-lg",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined mr-2",
							style: { fontSize: 20 },
							children: "send"
						}), submitting ? "Sending…" : "Submit for approval"]
					})]
				})
			]
		})]
	});
}
//#endregion
export { NewRequestPage as component };
