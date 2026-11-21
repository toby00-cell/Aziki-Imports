import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { a as formatMoney, f as relTime, o as getCurrentUser, r as api, u as nameOf } from "./api-u5osHFtK.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
//#region src/components/sparkline.tsx
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function Sparkline({ data, width = 96, height = 28, stroke = "currentColor", fill = "none", className }) {
	if (!data.length) return null;
	const min = Math.min(...data);
	const span = Math.max(...data) - min || 1;
	const step = data.length > 1 ? width / (data.length - 1) : 0;
	const d = data.map((v, i) => [i * step, height - (v - min) / span * height]).map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
	const area = `${d} L${width},${height} L0,${height} Z`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		width,
		height,
		viewBox: `0 0 ${width} ${height}`,
		className,
		"aria-hidden": true,
		children: [fill !== "none" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: area,
			fill,
			opacity: .15
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d,
			fill: "none",
			stroke,
			strokeWidth: 1.75,
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})]
	});
}
//#endregion
//#region src/routes/admin.index.tsx?tsr-split=component
function DashboardPage() {
	const navigate = useNavigate();
	const user = getCurrentUser();
	const isOwner = user?.role === "OWNER_ADMIN";
	(0, import_react.useEffect)(() => {
		if (user && user.role !== "OWNER_ADMIN") navigate({
			to: "/admin/my",
			replace: true
		});
	}, [user, navigate]);
	const { data: total = 0, isLoading: loadingTotal } = useQuery({
		queryKey: ["totalStock"],
		queryFn: api.totalStock
	});
	const { data: summaries = [] } = useQuery({
		queryKey: ["warehouseSummary"],
		queryFn: api.warehouseSummary
	});
	const { data: recent = [] } = useQuery({
		queryKey: ["recentTx"],
		queryFn: () => api.recentTransactions(10)
	});
	const { data: movement = [] } = useQuery({
		queryKey: ["stockMovement14"],
		queryFn: () => api.stockMovementByDay(14)
	});
	const { data: notifs = [] } = useQuery({
		queryKey: ["notifs", user?.id],
		queryFn: () => user ? api.notificationsFor(user) : Promise.resolve([]),
		enabled: !!user
	});
	const { data: pendingReqs = [] } = useQuery({
		queryKey: ["pendingReqs"],
		queryFn: api.listPendingWithdrawalRequests,
		enabled: isOwner
	});
	const totalValue = summaries.reduce((s, w) => s + w.totalUnits * 1e3, 0);
	const critical = notifs.filter((n) => n.type === "LOW_STOCK").length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "Dashboard",
		children: [
			isOwner && pendingReqs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/admin/requests",
				className: "mb-5 flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 shadow-sm hover:bg-amber-500/15",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "grid h-10 w-10 place-items-center rounded-lg bg-amber-500/20 text-amber-700",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined",
							children: "inbox"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "font-semibold",
							children: [
								pendingReqs.length,
								" withdrawal request",
								pendingReqs.length === 1 ? "" : "s",
								" awaiting approval"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs text-amber-800/80",
							children: "Tap to review and approve or reject."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						children: "chevron_right"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `grid gap-5 ${isOwner ? "md:grid-cols-3" : "md:grid-cols-2"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeroKpi, {
						label: "TOTAL ITEMS",
						value: loadingTotal ? "…" : total.toLocaleString(),
						trend: {
							dir: "up",
							text: "+12% vs last month"
						},
						icon: "inventory_2",
						spark: movement.map((m) => m.in + m.out)
					}),
					isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeroKpi, {
						label: "TOTAL VALUE",
						value: formatMoney(totalValue),
						trend: {
							dir: "up",
							text: "Updated just now"
						},
						icon: "payments",
						tone: "gold",
						spark: movement.map((m) => m.in)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeroKpi, {
						label: isOwner ? "PENDING REQUESTS" : "STOCK ALERTS",
						value: String(isOwner ? pendingReqs.length : critical),
						trend: {
							dir: (isOwner ? pendingReqs.length : critical) > 0 ? "down" : "up",
							text: isOwner ? "Staff withdrawal requests" : `${critical} items critically low`
						},
						icon: isOwner ? "inbox" : "warning",
						tone: !isOwner && critical > 0 ? "danger" : void 0
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-10 mb-3 text-[12px] font-semibold uppercase tracking-wider text-on-surface-variant",
				children: "Warehouses"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
				children: summaries.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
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
							className: "mt-0.5 text-xl font-bold text-foreground tabular",
							children: s.productCount
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[11px] uppercase tracking-wider text-on-surface-variant",
							children: "Units"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-0.5 text-xl font-bold text-foreground tabular",
							children: s.totalUnits.toLocaleString()
						})] })]
					})]
				}, s.warehouse.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-10 grid gap-6 lg:grid-cols-[1fr_360px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-card rounded-xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between border-b border-outline-variant/60 px-6 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-foreground",
							children: "Recent Activity"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/admin/transactions",
							className: "text-xs font-semibold text-accent hover:underline",
							children: "View All"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "divide-y divide-outline-variant/60",
						children: [recent.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "grid grid-cols-[40px_minmax(0,1fr)_auto] items-start gap-3 px-6 py-4 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full ${t.direction === "IN" ? "bg-primary/20 text-on-primary-container" : "bg-accent/10 text-accent"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "material-symbols-outlined",
										style: { fontSize: 20 },
										children: t.direction === "IN" ? "south_west" : "north_east"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "truncate font-medium text-foreground",
										children: [
											t.direction === "IN" ? "+" : "−",
											t.quantity.toLocaleString(),
											" ",
											nameOf.product(t.productId)
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-0.5 truncate text-xs text-on-surface-variant",
										children: [
											nameOf.warehouse(t.warehouseId),
											" · ",
											t.reason,
											" · by ",
											nameOf.user(t.recordedBy)
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "shrink-0 text-xs text-on-surface-variant",
									children: relTime(t.date)
								})
							]
						}, t.id)), recent.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: "p-6 text-sm text-on-surface-variant",
							children: "No activity yet."
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass-card rounded-xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border-b border-outline-variant/60 px-6 py-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-foreground",
							children: "Urgent Alerts"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "space-y-3 p-4",
						children: [notifs.slice(0, 5).map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-start gap-3 rounded-lg bg-surface-container-lowest p-3 text-sm shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `material-symbols-outlined mt-0.5 ${n.type === "LOW_STOCK" ? "text-destructive" : "text-accent"}`,
								style: { fontSize: 20 },
								children: n.type === "LOW_STOCK" ? "priority_high" : "info"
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
							children: "No alerts."
						})]
					})]
				})]
			})
		]
	});
}
function HeroKpi({ label, value, trend, icon, tone, spark }) {
	const isDanger = tone === "danger";
	const isGold = tone === "gold";
	const trendClass = isGold ? "text-primary-foreground/70" : trend.dir === "up" ? "text-success" : isDanger ? "text-destructive" : "text-on-surface-variant";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `relative overflow-hidden rounded-2xl p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${isGold ? "bg-primary text-primary-foreground" : "glass-card"} ${isDanger ? "border-l-4 border-l-destructive" : ""}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `text-[11px] font-semibold uppercase tracking-wider ${isGold ? "text-primary-foreground/70" : "text-on-surface-variant"}`,
					children: label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `grid h-9 w-9 place-items-center rounded-lg ${isDanger ? "bg-destructive/10 text-destructive" : isGold ? "bg-primary-foreground/10 text-primary-foreground" : "bg-primary/20 text-on-primary-container"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						style: { fontSize: 20 },
						children: icon
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `mt-3 hero-num ${isDanger ? "!text-destructive" : ""} ${isGold ? "!text-primary-foreground" : ""}`,
				children: value
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex items-end justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `flex items-center gap-1 text-xs font-semibold ${trendClass}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined",
						style: { fontSize: 16 },
						children: trend.dir === "up" ? "trending_up" : "trending_down"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: trend.text })]
				}), spark && spark.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkline, {
					data: spark,
					className: isDanger ? "text-destructive" : isGold ? "text-primary-foreground" : "text-foreground",
					fill: "currentColor",
					stroke: "currentColor"
				})]
			})
		]
	});
}
//#endregion
export { DashboardPage as component };
