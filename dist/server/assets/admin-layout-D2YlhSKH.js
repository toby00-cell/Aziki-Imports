import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useRouterState } from "./useRouterState-OLDFPMCk.js";
import { l as logout, o as getCurrentUser, r as api } from "./api-u5osHFtK.js";
import { o as toast } from "./router-BoFB7gWr.js";
import { t as cn } from "./utils-BgyBagvU.js";
//#region src/lib/offline-queue.ts
var import_react = /* @__PURE__ */ __toESM(require_react());
var QUEUE_KEY = "import_app_offline_queue";
function read() {
	if (typeof window === "undefined") return [];
	try {
		const raw = localStorage.getItem(QUEUE_KEY);
		return raw ? JSON.parse(raw) : [];
	} catch {
		return [];
	}
}
function write(queue) {
	if (typeof window === "undefined") return;
	localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
	window.dispatchEvent(new CustomEvent("offline-queue-changed"));
}
function queueCount() {
	return read().length;
}
function enqueueWithdrawal(entry) {
	const queue = read();
	const item = {
		...entry,
		id: `off_${Math.random().toString(36).slice(2, 10)}`,
		queuedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	queue.push(item);
	write(queue);
	return item;
}
function removeFromQueue(id) {
	write(read().filter((e) => e.id !== id));
}
function markNeedsReview(id, note) {
	write(read().map((e) => e.id === id ? {
		...e,
		needsReview: true,
		reviewNote: note
	} : e));
}
/**
* Replays every queued withdrawal against the real data layer, in order.
* Entries that apply successfully are removed from the queue. Entries that
* fail (e.g. the stock they referred to has since changed) are kept and
* flagged for review rather than silently dropped.
* Returns a summary so the caller can show a toast.
*/
async function syncOfflineQueue() {
	const queue = read().filter((e) => !e.needsReview);
	let synced = 0;
	let failed = 0;
	for (const entry of queue) try {
		await api.recordWithdrawal(entry.warehouseId, entry.productId, entry.quantity, entry.reason, entry.userId);
		removeFromQueue(entry.id);
		synced += 1;
	} catch (e) {
		markNeedsReview(entry.id, e.message || "Failed to sync");
		failed += 1;
	}
	return {
		synced,
		failed
	};
}
//#endregion
//#region src/components/admin-layout.tsx
var import_jsx_runtime = require_jsx_runtime();
/** Shows a badge with the number of withdrawals queued while offline, and
* automatically replays the queue the moment connectivity returns — this
* runs at the layout level so it fires regardless of which admin page the
* Owner/Admin is currently on, not only while sitting on Record Withdrawal. */
function useOfflineQueueBadge() {
	const [count, setCount] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		const refresh = () => setCount(queueCount());
		refresh();
		window.addEventListener("offline-queue-changed", refresh);
		const onOnline = async () => {
			if (queueCount() === 0) return;
			const { synced, failed } = await syncOfflineQueue();
			setCount(queueCount());
			if (synced > 0) toast.success(`${synced} offline ${synced === 1 ? "entry" : "entries"} synced`);
			if (failed > 0) toast.error(`${failed} offline ${failed === 1 ? "entry" : "entries"} need review`);
		};
		window.addEventListener("online", onOnline);
		return () => {
			window.removeEventListener("offline-queue-changed", refresh);
			window.removeEventListener("online", onOnline);
		};
	}, []);
	return count;
}
var NAV = [
	{
		to: "/admin",
		label: "Dashboard",
		icon: "dashboard",
		exact: true,
		ownerOnly: true,
		primaryMobile: true
	},
	{
		to: "/admin/my",
		label: "My workspace",
		icon: "dashboard",
		staffOnly: true,
		primaryMobile: true
	},
	{
		to: "/admin/warehouses",
		label: "Warehouses",
		icon: "warehouse",
		primaryMobile: true
	},
	{
		to: "/admin/products",
		label: "Products",
		icon: "inventory_2"
	},
	{
		to: "/admin/imports",
		label: "Record Import",
		icon: "call_received",
		ownerOnly: true
	},
	{
		to: "/admin/withdrawals",
		label: "Take Out Stock",
		icon: "call_made",
		ownerOnly: true
	},
	{
		to: "/admin/requests/new",
		label: "New Request",
		icon: "send",
		staffOnly: true,
		primaryMobile: true
	},
	{
		to: "/admin/requests",
		label: "Pending Requests",
		icon: "inbox",
		ownerOnly: true,
		primaryMobile: true
	},
	{
		to: "/admin/requests",
		label: "My Requests",
		icon: "inbox",
		staffOnly: true,
		primaryMobile: true
	},
	{
		to: "/admin/reconciliation",
		label: "Reconciliation",
		icon: "fact_check",
		ownerOnly: true
	},
	{
		to: "/admin/orders",
		label: "Orders",
		icon: "receipt_long"
	},
	{
		to: "/admin/transactions",
		label: "History",
		icon: "history",
		primaryMobile: true
	},
	{
		to: "/admin/reports",
		label: "Reports",
		icon: "bar_chart",
		ownerOnly: true
	},
	{
		to: "/admin/alerts",
		label: "Alerts",
		icon: "notifications"
	},
	{
		to: "/admin/staff",
		label: "Staff",
		icon: "group",
		ownerOnly: true
	}
];
function isActive(item, path) {
	return item.exact ? path === item.to : path === item.to || path.startsWith(item.to + "/");
}
function AdminLayout({ children, title }) {
	const unsyncedCount = useOfflineQueueBadge();
	const [user, setUser] = (0, import_react.useState)(null);
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	const navigate = useNavigate();
	const path = useRouterState({ select: (s) => s.location.pathname });
	(0, import_react.useEffect)(() => {
		const u = getCurrentUser();
		if (!u) {
			navigate({ to: "/login" });
			return;
		}
		setUser(u);
	}, [navigate]);
	(0, import_react.useEffect)(() => {
		setMenuOpen(false);
	}, [path]);
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid min-h-screen place-items-center bg-surface text-sm text-on-surface-variant",
		children: "Loading…"
	});
	const items = NAV.filter((n) => {
		if (n.ownerOnly && user.role !== "OWNER_ADMIN") return false;
		if (n.staffOnly && user.role !== "STAFF") return false;
		return true;
	});
	const mobileItems = items.filter((n) => n.primaryMobile).slice(0, 4);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-surface",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "fixed inset-y-0 left-0 z-40 hidden w-72 flex-col bg-sidebar text-sidebar-foreground lg:flex",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 border-b border-sidebar-border px-5 py-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sidebar-primary text-sidebar-primary-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								children: "local_shipping"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "truncate text-base font-extrabold leading-tight",
								children: "Aziki Imports"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground/60",
								children: "Stock system"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "flex-1 space-y-1 overflow-y-auto p-3",
						children: [items.map((item) => {
							const active = isActive(item, path);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: item.to,
								className: cn("flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition", active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined",
									style: { fontSize: 20 },
									children: item.icon
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: item.label
								})]
							}, "d" + item.to + item.label);
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/",
							className: "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-sidebar-foreground/80 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 20 },
								children: "storefront"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View storefront" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t border-sidebar-border p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-3 px-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "truncate text-sm font-bold",
								children: user.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "truncate text-xs text-sidebar-foreground/60",
								children: [
									user.role === "OWNER_ADMIN" ? "Owner / Admin" : "Staff",
									" · ",
									user.email
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => {
								logout();
								navigate({ to: "/login" });
							},
							className: "flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sidebar-accent text-sm font-bold text-sidebar-accent-foreground transition active:scale-[0.98]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 20 },
								children: "logout"
							}), " Sign out"]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "lg:pl-72",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "app-shell relative min-h-screen bg-surface pb-28 lg:pb-12",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
							className: "blur-bar sticky top-0 z-30 flex h-16 items-center gap-3 px-5 lg:h-20 lg:px-8",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "grid h-11 w-11 shrink-0 place-items-center rounded-full text-foreground transition hover:bg-surface-container active:scale-95 lg:hidden",
									onClick: () => setMenuOpen(true),
									"aria-label": "Open menu",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined",
										children: "menu"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "min-w-0 flex-1 truncate text-lg font-extrabold tracking-tight text-foreground lg:text-2xl",
									children: title
								}),
								unsyncedCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex items-center gap-1 rounded-full bg-warn/20 px-2.5 py-1 text-[11px] font-semibold text-warn-foreground",
									title: "Withdrawals recorded offline, waiting to sync",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-[14px]",
											children: "cloud_off"
										}),
										unsyncedCount,
										" unsynced"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-extrabold text-primary-foreground shadow-gold",
									children: user.name.slice(0, 1)
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "px-5 pt-2 lg:px-8 lg:pt-4",
							children
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
							className: "fixed bottom-0 left-0 right-0 z-40 pb-3 lg:hidden",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "app-shell px-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center justify-around rounded-2xl border border-outline-variant bg-card/95 px-2 py-2 shadow-card backdrop-blur",
									children: mobileItems.map((item) => {
										const active = isActive(item, path);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: item.to,
											className: "flex min-w-0 flex-1 basis-0 flex-col items-center gap-1 px-1 py-0.5 text-[10px] font-bold text-on-surface-variant",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: cn("grid h-11 w-11 place-items-center rounded-full transition active:scale-95", active ? "bg-primary text-primary-foreground shadow-gold" : "text-on-surface-variant"),
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined",
													style: { fontSize: 22 },
													children: item.icon
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: cn("truncate", active && "text-foreground"),
												children: item.label
											})]
										}, item.to + item.label);
									})
								})
							})
						})
					]
				})
			}),
			menuOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-foreground/50 backdrop-blur-sm",
				onClick: () => setMenuOpen(false)
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "fixed inset-y-0 left-0 z-50 flex w-[78%] max-w-xs flex-col rounded-r-2xl bg-sidebar text-sidebar-foreground shadow-modal",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 border-b border-sidebar-border px-5 py-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sidebar-primary text-sidebar-primary-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								children: "local_shipping"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "truncate text-base font-extrabold leading-tight",
								children: "Aziki Imports"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground/60",
								children: "Stock system"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "flex-1 space-y-1 overflow-y-auto p-3",
						children: [items.map((item) => {
							const active = isActive(item, path);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: item.to,
								className: cn("flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition", active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined",
									style: { fontSize: 20 },
									children: item.icon
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: item.label
								})]
							}, item.to + item.label);
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/",
							className: "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-sidebar-foreground/80 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 20 },
								children: "storefront"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View storefront" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t border-sidebar-border p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-3 px-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "truncate text-sm font-bold",
								children: user.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "truncate text-xs text-sidebar-foreground/60",
								children: [
									user.role === "OWNER_ADMIN" ? "Owner / Admin" : "Staff",
									" · ",
									user.email
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => {
								logout();
								navigate({ to: "/login" });
							},
							className: "flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sidebar-accent text-sm font-bold text-sidebar-accent-foreground transition active:scale-[0.98]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 20 },
								children: "logout"
							}), " Sign out"]
						})]
					})
				]
			})] })
		]
	});
}
//#endregion
export { enqueueWithdrawal as n, AdminLayout as t };
