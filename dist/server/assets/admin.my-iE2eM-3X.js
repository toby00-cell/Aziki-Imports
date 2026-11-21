import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { f as relTime, o as getCurrentUser, r as api, u as nameOf } from "./api-u5osHFtK.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
//#region src/routes/admin.my.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function StaffDashboard() {
	const navigate = useNavigate();
	const user = getCurrentUser();
	(0, import_react.useEffect)(() => {
		if (user && user.role === "OWNER_ADMIN") navigate({
			to: "/admin",
			replace: true
		});
	}, [user, navigate]);
	const { data: summaries = [] } = useQuery({
		queryKey: ["warehouseSummary"],
		queryFn: api.warehouseSummary
	});
	const { data: myReqs = [] } = useQuery({
		queryKey: ["myReqs", user?.id],
		queryFn: () => user ? api.listMyWithdrawalRequests(user.id) : Promise.resolve([]),
		enabled: !!user
	});
	const { data: notifs = [] } = useQuery({
		queryKey: ["notifs", user?.id],
		queryFn: () => user ? api.notificationsFor(user) : Promise.resolve([]),
		enabled: !!user
	});
	const mine = summaries.filter((s) => user?.warehouseIds.includes(s.warehouse.id));
	const pending = myReqs.filter((r) => r.status === "PENDING").length;
	const units = mine.reduce((s, w) => s + w.totalUnits, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "My workspace",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "MY WAREHOUSES",
						value: String(mine.length),
						icon: "warehouse"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "UNITS I OVERSEE",
						value: units.toLocaleString(),
						icon: "inventory_2"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "PENDING REQUESTS",
						value: String(pending),
						icon: "hourglass_top"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/admin/requests/new",
				className: "mt-5 flex items-center gap-3 rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm transition hover:opacity-95",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						children: "send"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "font-bold",
							children: "Submit a withdrawal request"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs opacity-80",
							children: "Attach a receipt photo — the owner approves it."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						children: "chevron_right"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-8 mb-3 text-[12px] font-semibold uppercase tracking-wider text-on-surface-variant",
				children: "My assigned warehouses"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
				children: [mine.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/admin/warehouses/$id",
					params: { id: s.warehouse.id },
					className: "glass-card rounded-xl p-6 shadow-sm transition hover:shadow-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/20 text-on-primary-container",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								children: "warehouse"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "truncate font-semibold text-foreground",
								children: s.warehouse.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "truncate text-xs text-on-surface-variant",
								children: s.warehouse.location
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 grid grid-cols-2 gap-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[11px] uppercase tracking-wider text-on-surface-variant",
							children: "Products"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-0.5 text-xl font-bold tabular text-foreground",
							children: s.productCount
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[11px] uppercase tracking-wider text-on-surface-variant",
							children: "Units"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-0.5 text-xl font-bold tabular text-foreground",
							children: s.totalUnits.toLocaleString()
						})] })]
					})]
				}, s.warehouse.id)), mine.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-card grid place-items-center gap-2 rounded-xl p-10 text-center sm:col-span-2 lg:col-span-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "empty-halo",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined",
								style: { fontSize: 36 },
								children: "warehouse"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold text-foreground",
							children: "No warehouses assigned yet"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "max-w-xs text-sm text-on-surface-variant",
							children: "Ask the owner to assign you to a warehouse."
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 grid gap-6 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-card rounded-xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between border-b border-outline-variant/60 px-6 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-foreground",
							children: "My recent requests"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/admin/requests",
							className: "text-xs font-semibold text-accent hover:underline",
							children: "View all"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "divide-y divide-outline-variant/60",
						children: [myReqs.slice(0, 5).map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-center gap-3 px-6 py-4 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "truncate font-medium text-foreground",
									children: [
										r.quantity.toLocaleString(),
										" × ",
										nameOf.product(r.productId)
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "truncate text-xs text-on-surface-variant",
									children: [
										nameOf.warehouse(r.warehouseId),
										" · ",
										relTime(r.date)
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `chip ${r.status === "APPROVED" ? "chip-success" : r.status === "REJECTED" ? "chip-danger" : "chip-neutral"}`,
								children: r.status
							})]
						}, r.id)), myReqs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: "p-6 text-sm text-on-surface-variant",
							children: "No requests yet."
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-card rounded-xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border-b border-outline-variant/60 px-6 py-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-foreground",
							children: "Notifications"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "space-y-3 p-4",
						children: [notifs.slice(0, 5).map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-start gap-3 rounded-lg bg-surface-container-lowest p-3 text-sm shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined mt-0.5 text-accent",
								style: { fontSize: 20 },
								children: "info"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "truncate font-medium text-foreground",
									children: n.message
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs text-on-surface-variant",
									children: relTime(n.timestamp)
								})]
							})]
						}, n.id)), notifs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: "p-4 text-sm text-on-surface-variant",
							children: "Nothing new."
						})]
					})]
				})]
			})
		]
	});
}
function StatCard({ label, value, icon }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "glass-card rounded-2xl p-6 shadow-sm",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid h-9 w-9 place-items-center rounded-lg bg-primary/20 text-on-primary-container",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "material-symbols-outlined",
					style: { fontSize: 20 },
					children: icon
				})
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-3 hero-num",
			children: value
		})]
	});
}
//#endregion
export { StaffDashboard as component };
