import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { i as formatDate, o as getCurrentUser, r as api, u as nameOf } from "./api-u5osHFtK.js";
import { b as useQueryClient, o as toast } from "./router-BoFB7gWr.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as Textarea } from "./textarea-DvbS4LXT.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
import { a as DialogHeader, i as DialogFooter, n as DialogContent, o as DialogTitle, r as DialogDescription, t as Dialog } from "./dialog-CXvru-0z.js";
//#region src/routes/admin.requests.index.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function statusChip(status) {
	switch (status) {
		case "PENDING": return "bg-amber-500/15 text-amber-700";
		case "APPROVED": return "bg-success/15 text-success";
		case "REJECTED": return "bg-destructive/15 text-destructive";
	}
}
var statusLabel = {
	PENDING: "Pending",
	APPROVED: "Approved",
	REJECTED: "Rejected"
};
function RequestsPage() {
	const user = getCurrentUser();
	const qc = useQueryClient();
	const isOwner = user?.role === "OWNER_ADMIN";
	const { data: requests = [], isLoading, error } = useQuery({
		queryKey: ["withdrawalRequests", isOwner ? "pending" : user?.id],
		queryFn: () => isOwner ? api.listPendingWithdrawalRequests() : api.listMyWithdrawalRequests(user.id),
		enabled: !!user
	});
	const [preview, setPreview] = (0, import_react.useState)(null);
	const [rejecting, setRejecting] = (0, import_react.useState)(null);
	const [rejectNote, setRejectNote] = (0, import_react.useState)("");
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!rejecting) setRejectNote("");
	}, [rejecting]);
	async function approve(req) {
		if (!user) return;
		setBusyId(req.id);
		try {
			await api.approveWithdrawalRequest(req.id, user.id);
			qc.invalidateQueries();
			toast.success("Request approved and stock updated");
		} catch (e) {
			toast.error(e.message);
		} finally {
			setBusyId(null);
		}
	}
	async function confirmReject() {
		if (!user || !rejecting) return;
		setBusyId(rejecting.id);
		try {
			await api.rejectWithdrawalRequest(rejecting.id, user.id, rejectNote.trim());
			qc.invalidateQueries();
			toast.success("Request rejected");
			setRejecting(null);
		} catch (e) {
			toast.error(e.message);
		} finally {
			setBusyId(null);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: isOwner ? "Pending withdrawal requests" : "My withdrawal requests",
		children: [
			!isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-4 flex justify-end",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/admin/requests/new",
					className: "inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground shadow-sm hover:opacity-90",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						style: { fontSize: 18 },
						children: "send"
					}), "New request"]
				})
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {}) : isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, {}) : requests.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, { isOwner }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "space-y-3",
				children: requests.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "glass-card rounded-xl p-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-start gap-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setPreview(r.receiptImage),
								className: "shrink-0 overflow-hidden rounded-lg ring-1 ring-outline-variant transition hover:opacity-90",
								"aria-label": "View full-size receipt",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: r.receiptImage,
									alt: "Receipt",
									className: "h-20 w-20 object-cover"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusChip(r.status)}`,
											children: statusLabel[r.status]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-on-surface-variant",
											children: formatDate(r.date)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-1 text-sm font-semibold text-foreground",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "tabular",
												children: r.quantity.toLocaleString()
											}),
											" × ",
											nameOf.product(r.productId)
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs text-on-surface-variant",
										children: [
											nameOf.warehouse(r.warehouseId),
											" · Submitted by ",
											nameOf.user(r.requestedBy)
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-sm text-foreground",
										children: r.reason
									}),
									r.status === "REJECTED" && r.decisionNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-destructive",
										children: ["Owner note: ", r.decisionNote]
									}),
									r.status === "APPROVED" && r.decidedBy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-success",
										children: ["Approved by ", nameOf.user(r.decidedBy)]
									})
								]
							}),
							isOwner && r.status === "PENDING" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex w-full gap-2 sm:w-auto sm:flex-col",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									className: "h-11 flex-1 bg-success text-success-foreground hover:bg-success/90 sm:w-40 sm:flex-none",
									disabled: busyId === r.id,
									onClick: () => approve(r),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined mr-1",
										style: { fontSize: 18 },
										children: "check"
									}), "Approve"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									className: "h-11 flex-1 border-destructive/50 text-destructive hover:bg-destructive/10 sm:w-40 sm:flex-none",
									disabled: busyId === r.id,
									onClick: () => setRejecting(r),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined mr-1",
										style: { fontSize: 18 },
										children: "close"
									}), "Reject"]
								})]
							})
						]
					})
				}, r.id))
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
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: !!rejecting,
				onOpenChange: (o) => !o && setRejecting(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Reject this request?" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: "Add an optional note the staff member will see with the rejection." })] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						value: rejectNote,
						onChange: (e) => setRejectNote(e.target.value),
						placeholder: "e.g. Please attach a clearer receipt, or use Warehouse B stock instead.",
						rows: 4
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setRejecting(null),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						className: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
						onClick: confirmReject,
						disabled: busyId === rejecting?.id,
						children: "Reject request"
					})] })
				] })
			})
		]
	});
}
function LoadingState() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid place-items-center rounded-xl border bg-card p-12 text-sm text-on-surface-variant",
		children: "Loading requests…"
	});
}
function ErrorState() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive",
		children: "Could not load requests. Please refresh."
	});
}
function EmptyState({ isOwner }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid place-items-center rounded-xl border bg-card p-12 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "material-symbols-outlined text-on-surface-variant",
				style: { fontSize: 40 },
				children: "inbox"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm font-semibold",
				children: isOwner ? "No pending requests" : "No requests yet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-xs text-on-surface-variant",
				children: isOwner ? "Staff withdrawal requests will show up here for your approval." : "Submit your first request to take stock out of a warehouse."
			}),
			!isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/admin/requests/new",
				className: "mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "material-symbols-outlined",
					style: { fontSize: 18 },
					children: "send"
				}), "New request"]
			})
		]
	});
}
//#endregion
export { RequestsPage as component };
