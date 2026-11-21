import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { o as getCurrentUser, r as api } from "./api-u5osHFtK.js";
import { b as useQueryClient, o as toast } from "./router-BoFB7gWr.js";
import { t as cn } from "./utils-BgyBagvU.js";
import { r as useComposedRefs } from "./dist-CQRdqqP5.js";
import { n as buttonVariants, t as Button } from "./button-9ECdD2f0.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as Label } from "./label-Cu0-nJIx.js";
import { t as Textarea } from "./textarea-DvbS4LXT.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-CcWqg8pM.js";
import { t as CircleCheck } from "./circle-check-ByqvBFO2.js";
import { t as TriangleAlert } from "./triangle-alert-Bg7EpV9t.js";
import { t as WifiOff } from "./wifi-off-DU6r-6xe.js";
import { n as enqueueWithdrawal, t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
import { m as composeEventHandlers, p as createContextScope } from "./Combination-CFT5x2Eq.js";
import { a as DialogOverlay, c as DialogTrigger, i as DialogDescription, l as createDialogScope, n as DialogClose, o as DialogPortal, r as DialogContent, s as DialogTitle, t as Dialog } from "./dist-CRZMnhb3.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowUpFromLine = createLucideIcon("arrow-up-from-line", [
	["path", {
		d: "m18 9-6-6-6 6",
		key: "kcunyi"
	}],
	["path", {
		d: "M12 3v14",
		key: "7cf3v8"
	}],
	["path", {
		d: "M5 21h14",
		key: "11awu3"
	}]
]);
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Settings2 = createLucideIcon("settings-2", [
	["path", {
		d: "M14 17H5",
		key: "gfn3mx"
	}],
	["path", {
		d: "M19 7h-9",
		key: "6i9tg"
	}],
	["circle", {
		cx: "17",
		cy: "17",
		r: "3",
		key: "18b49y"
	}],
	["circle", {
		cx: "7",
		cy: "7",
		r: "3",
		key: "dfmy0x"
	}]
]);
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Wifi = createLucideIcon("wifi", [
	["path", {
		d: "M12 20h.01",
		key: "zekei9"
	}],
	["path", {
		d: "M2 8.82a15 15 0 0 1 20 0",
		key: "dnpr2z"
	}],
	["path", {
		d: "M5 12.859a10 10 0 0 1 14 0",
		key: "1x1e6c"
	}],
	["path", {
		d: "M8.5 16.429a5 5 0 0 1 7 0",
		key: "1bycff"
	}]
]);
//#endregion
//#region node_modules/@radix-ui/react-alert-dialog/dist/index.mjs
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", {
	value,
	configurable: true
});
var [createAlertDialogContext, createAlertDialogScope] = createContextScope("AlertDialog", [createDialogScope]);
var useDialogScope = createDialogScope();
var AlertDialog$1 = /* @__PURE__ */ __name((props) => {
	const { __scopeAlertDialog, ...alertDialogProps } = props;
	const dialogScope = useDialogScope(__scopeAlertDialog);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		...dialogScope,
		...alertDialogProps,
		modal: true
	});
}, "AlertDialog");
import_react.forwardRef(/* @__PURE__ */ __name(function AlertDialogTrigger2(props, forwardedRef) {
	const { __scopeAlertDialog, ...triggerProps } = props;
	const dialogScope = useDialogScope(__scopeAlertDialog);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
		...dialogScope,
		...triggerProps,
		ref: forwardedRef
	});
}, "AlertDialogTrigger"));
var AlertDialogPortal$1 = /* @__PURE__ */ __name((props) => {
	const { __scopeAlertDialog, ...portalProps } = props;
	const dialogScope = useDialogScope(__scopeAlertDialog);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogPortal, {
		...dialogScope,
		...portalProps
	});
}, "AlertDialogPortal");
var AlertDialogOverlay$1 = import_react.forwardRef(/* @__PURE__ */ __name(function AlertDialogOverlay2(props, forwardedRef) {
	const { __scopeAlertDialog, ...overlayProps } = props;
	const dialogScope = useDialogScope(__scopeAlertDialog);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, {
		...dialogScope,
		...overlayProps,
		ref: forwardedRef
	});
}, "AlertDialogOverlay"));
var [AlertDialogContentProvider, useAlertDialogContentContext] = createAlertDialogContext("AlertDialogContent");
var AlertDialogContent$1 = import_react.forwardRef(/* @__PURE__ */ __name(function AlertDialogContent2(props, forwardedRef) {
	const { __scopeAlertDialog, children, ...contentProps } = props;
	const dialogScope = useDialogScope(__scopeAlertDialog);
	const contentRef = import_react.useRef(null);
	const composedRefs = useComposedRefs(forwardedRef, contentRef);
	const cancelRef = import_react.useRef(null);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogContentProvider, {
		scope: __scopeAlertDialog,
		cancelRef,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
			role: "alertdialog",
			...dialogScope,
			...contentProps,
			ref: composedRefs,
			onOpenAutoFocus: composeEventHandlers(contentProps.onOpenAutoFocus, (event) => {
				event.preventDefault();
				cancelRef.current?.focus({ preventScroll: true });
			}),
			onPointerDownOutside: (event) => event.preventDefault(),
			onInteractOutside: (event) => event.preventDefault(),
			children
		})
	});
}, "AlertDialogContent"));
var AlertDialogTitle$1 = import_react.forwardRef(/* @__PURE__ */ __name(function AlertDialogTitle2(props, forwardedRef) {
	const { __scopeAlertDialog, ...titleProps } = props;
	const dialogScope = useDialogScope(__scopeAlertDialog);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
		...dialogScope,
		...titleProps,
		ref: forwardedRef
	});
}, "AlertDialogTitle"));
var AlertDialogDescription$1 = import_react.forwardRef(/* @__PURE__ */ __name(function AlertDialogDescription2(props, forwardedRef) {
	const { __scopeAlertDialog, ...descriptionProps } = props;
	const dialogScope = useDialogScope(__scopeAlertDialog);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
		...dialogScope,
		...descriptionProps,
		ref: forwardedRef
	});
}, "AlertDialogDescription"));
var AlertDialogAction$1 = import_react.forwardRef(/* @__PURE__ */ __name(function AlertDialogAction2(props, forwardedRef) {
	const { __scopeAlertDialog, ...actionProps } = props;
	const dialogScope = useDialogScope(__scopeAlertDialog);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
		...dialogScope,
		...actionProps,
		ref: forwardedRef
	});
}, "AlertDialogAction"));
var CANCEL_NAME = "AlertDialogCancel";
var AlertDialogCancel$1 = import_react.forwardRef(/* @__PURE__ */ __name(function AlertDialogCancel2(props, forwardedRef) {
	const { __scopeAlertDialog, ...cancelProps } = props;
	const { cancelRef } = useAlertDialogContentContext(CANCEL_NAME, __scopeAlertDialog);
	const dialogScope = useDialogScope(__scopeAlertDialog);
	const ref = useComposedRefs(forwardedRef, cancelRef);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
		...dialogScope,
		...cancelProps,
		ref
	});
}, "AlertDialogCancel"));
var Root2 = AlertDialog$1;
var Portal2 = AlertDialogPortal$1;
var Overlay2 = AlertDialogOverlay$1;
var Content2 = AlertDialogContent$1;
var Action = AlertDialogAction$1;
var Cancel = AlertDialogCancel$1;
var Title2 = AlertDialogTitle$1;
var Description2 = AlertDialogDescription$1;
//#endregion
//#region src/components/ui/alert-dialog.tsx
var AlertDialog = Root2;
var AlertDialogPortal = Portal2;
var AlertDialogOverlay = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Overlay2, {
	className: cn("fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0", className),
	...props,
	ref
}));
AlertDialogOverlay.displayName = Overlay2.displayName;
var AlertDialogContent = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogOverlay, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Content2, {
	ref,
	className: cn("fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:rounded-lg", className),
	...props
})] }));
AlertDialogContent.displayName = Content2.displayName;
var AlertDialogHeader = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col space-y-2 text-center sm:text-left", className),
	...props
});
AlertDialogHeader.displayName = "AlertDialogHeader";
var AlertDialogFooter = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className),
	...props
});
AlertDialogFooter.displayName = "AlertDialogFooter";
var AlertDialogTitle = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Title2, {
	ref,
	className: cn("text-lg font-semibold", className),
	...props
}));
AlertDialogTitle.displayName = Title2.displayName;
var AlertDialogDescription = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Description2, {
	ref,
	className: cn("text-sm text-muted-foreground", className),
	...props
}));
AlertDialogDescription.displayName = Description2.displayName;
var AlertDialogAction = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Action, {
	ref,
	className: cn(buttonVariants(), className),
	...props
}));
AlertDialogAction.displayName = Action.displayName;
var AlertDialogCancel = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cancel, {
	ref,
	className: cn(buttonVariants({ variant: "outline" }), "mt-2 sm:mt-0", className),
	...props
}));
AlertDialogCancel.displayName = Cancel.displayName;
//#endregion
//#region src/routes/admin.withdrawals.tsx?tsr-split=component
var THRESHOLD_KEY = "import_app_withdrawal_threshold";
function WithdrawalPage() {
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
	const [warehouseId, setWarehouseId] = (0, import_react.useState)("");
	const [productId, setProductId] = (0, import_react.useState)("");
	const [quantity, setQuantity] = (0, import_react.useState)("");
	const [reason, setReason] = (0, import_react.useState)("");
	const [confirmation, setConfirmation] = (0, import_react.useState)(null);
	const [confirmOpen, setConfirmOpen] = (0, import_react.useState)(false);
	const [threshold, setThreshold] = (0, import_react.useState)(100);
	(0, import_react.useEffect)(() => {
		const raw = typeof window !== "undefined" ? localStorage.getItem(THRESHOLD_KEY) : null;
		if (raw) setThreshold(Number(raw) || 100);
	}, []);
	function saveThreshold(v) {
		setThreshold(v);
		localStorage.setItem(THRESHOLD_KEY, String(v));
	}
	const [online, setOnline] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
		const on = () => setOnline(true), off = () => setOnline(false);
		window.addEventListener("online", on);
		window.addEventListener("offline", off);
		return () => {
			window.removeEventListener("online", on);
			window.removeEventListener("offline", off);
		};
	}, []);
	const { data: invRows = [] } = useQuery({
		queryKey: ["warehouseInv", warehouseId],
		queryFn: () => warehouseId ? api.warehouseInventory(warehouseId) : Promise.resolve([]),
		enabled: !!warehouseId
	});
	const availableProducts = (0, import_react.useMemo)(() => invRows.filter((r) => r.quantity > 0), [invRows]);
	const { data: currentStock = 0 } = useQuery({
		queryKey: [
			"stock",
			warehouseId,
			productId
		],
		queryFn: () => api.currentStock(warehouseId, productId),
		enabled: !!warehouseId && !!productId
	});
	const selectedProduct = availableProducts.find((a) => a.product.id === productId)?.product;
	const warehouseName = warehouses.find((w) => w.id === warehouseId)?.name || "";
	function attemptSubmit() {
		if (!warehouseId || !productId || !quantity || !reason.trim()) {
			toast.error("Fill every field");
			return;
		}
		if (Number(quantity) <= 0) {
			toast.error("Quantity must be greater than zero");
			return;
		}
		if (Number(quantity) > currentStock) {
			toast.error("Not enough stock in this warehouse");
			return;
		}
		if (Number(quantity) >= threshold) {
			setConfirmOpen(true);
			return;
		}
		doSubmit();
	}
	async function doSubmit() {
		setConfirmOpen(false);
		if (!online) {
			enqueueWithdrawal({
				warehouseId,
				productId,
				productName: selectedProduct?.name || "",
				quantity: Number(quantity),
				reason: reason.trim(),
				userId: user.id
			});
			toast.success("Saved locally — will sync automatically when back online");
			setConfirmation({
				before: currentStock,
				after: currentStock - Number(quantity),
				product: selectedProduct?.name || ""
			});
			setQuantity("");
			setReason("");
			return;
		}
		try {
			const res = await api.recordWithdrawal(warehouseId, productId, Number(quantity), reason.trim(), user.id);
			setConfirmation({
				before: currentStock,
				after: res.newLevel,
				product: selectedProduct?.name || ""
			});
			setQuantity("");
			setReason("");
			qc.invalidateQueries();
			toast.success("Stock taken out and recorded");
		} catch (e) {
			toast.error(e.message);
		}
	}
	if (whError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		title: "Take out stock",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, { message: "Could not load warehouses." })
	});
	if (whLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		title: "Take out stock",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, {})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "Take out stock",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-sm text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpFromLine, { className: "h-4 w-4" }), " Every entry is permanent and appears in the audit trail."]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 rounded-full border bg-card px-2 py-1 text-[11px]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings2, { className: "h-3 w-3 text-muted-foreground" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted-foreground",
								children: "Confirm above"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								value: threshold,
								onChange: (e) => saveThreshold(Math.max(1, Number(e.target.value) || 1)),
								className: "w-16 rounded border bg-background px-1 py-0.5 text-xs"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted-foreground",
								children: "units"
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${online ? "bg-success/15 text-success" : "bg-warn/20 text-warn-foreground"}`,
						children: online ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "h-3 w-3" }), " Online"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "h-3 w-3" }), " Offline — entries will sync later"] })
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4 rounded-xl border bg-card p-4 sm:p-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Warehouse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: warehouseId,
							onValueChange: (v) => {
								setWarehouseId(v);
								setProductId("");
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Choose warehouse" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: warehouses.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
								value: w.id,
								children: w.name
							}, w.id)) })]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Product" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: productId,
							onValueChange: setProductId,
							disabled: !warehouseId,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: warehouseId ? "Choose product" : "Pick a warehouse first" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [availableProducts.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectItem, {
								value: r.product.id,
								children: [
									r.product.name,
									" (",
									r.quantity.toLocaleString(),
									" on hand)"
								]
							}, r.product.id)), availableProducts.length === 0 && warehouseId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-2 text-xs text-muted-foreground",
								children: "No stock in this warehouse."
							})] })]
						})] })]
					}),
					productId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-muted p-3 text-sm",
						children: ["Current stock in warehouse: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-bold",
							children: currentStock.toLocaleString()
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3 sm:grid-cols-[160px_1fr]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Quantity to take out" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "number",
							min: 1,
							value: quantity,
							onChange: (e) => setQuantity(e.target.value === "" ? "" : Number(e.target.value)),
							className: "h-12 text-lg"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Reason / note" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							value: reason,
							onChange: (e) => setReason(e.target.value),
							placeholder: "Sold to Balogun Market, damaged in transit, etc."
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: attemptSubmit,
						className: "h-12 w-full text-base sm:w-auto sm:px-8",
						children: "Confirm — Take out stock"
					})
				]
			}),
			confirmation && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5 shrink-0 text-success" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "font-semibold",
					children: [confirmation.product, ": recorded"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-muted-foreground",
					children: [
						"Before: ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
							className: "text-foreground",
							children: confirmation.before.toLocaleString()
						}),
						" → After: ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
							className: "text-foreground",
							children: confirmation.after.toLocaleString()
						})
					]
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialog, {
				open: confirmOpen,
				onOpenChange: setConfirmOpen,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogTitle, {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-5 w-5 text-warn-foreground" }), "Large withdrawal — please confirm"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogDescription, {
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"You're about to remove ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: Number(quantity).toLocaleString() }),
							" units of",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: selectedProduct?.name }),
							" from ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: warehouseName }),
							"."
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-muted-foreground",
							children: [
								"This is at or above your alert threshold of ",
								threshold.toLocaleString(),
								" units. This action can't be undone and will appear permanently in the audit trail."
							]
						})]
					})
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogFooter, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogCancel, { children: "Cancel" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogAction, {
					onClick: doSubmit,
					children: "Yes, take out stock"
				})] })] })
			})
		]
	});
}
function LoadingState() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid place-items-center rounded-xl border bg-card p-16 text-sm text-muted-foreground",
		children: "Loading…"
	});
}
function ErrorState({ message }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid place-items-center rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-sm text-destructive",
		children: message
	});
}
//#endregion
export { WithdrawalPage as component };
