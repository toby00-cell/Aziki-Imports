import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { o as toast } from "./router-BoFB7gWr.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as Label } from "./label-Cu0-nJIx.js";
import { t as Textarea } from "./textarea-DvbS4LXT.js";
import { n as Bell, r as ArrowRight, t as Store } from "./store-COy7KT36.js";
import { a as CreditCard, i as LayoutDashboard, n as ShoppingCart, o as BookOpen, r as Menu, t as Truck } from "./truck-Dn4KlWnj.js";
import { t as ChevronDown } from "./chevron-down-CGuM8TH1.js";
import { t as CircleCheck } from "./circle-check-ByqvBFO2.js";
import { t as ShieldCheck } from "./shield-check-lrTQaEgO.js";
import { t as Users } from "./users-C6mZ48rq.js";
import { t as Warehouse } from "./warehouse-DWEshlsI.js";
import { t as WifiOff } from "./wifi-off-DU6r-6xe.js";
import { t as X } from "./x-vSJGnsMr.js";
//#region src/routes/index.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var WAVE_A = [
	{
		icon: Warehouse,
		title: "Multi-warehouse visibility",
		desc: "See combined and per-warehouse stock in real time, no matter how many locations your business runs."
	},
	{
		icon: Users,
		title: "Staff request & approval",
		desc: "Staff submit withdrawal requests with a receipt photo. Only an Owner/Admin can approve and release stock."
	},
	{
		icon: Bell,
		title: "Real-time alerts",
		desc: "Low-stock and unusual-withdrawal alerts come from real thresholds and historical averages, not placeholders."
	}
];
var WAVE_B = [
	{
		icon: ShieldCheck,
		title: "Permanent transaction log",
		desc: "Every import, withdrawal, sale, and reconciliation is written as an immutable record. There is no route to edit or delete it."
	},
	{
		icon: WifiOff,
		title: "Offline-first PWA",
		desc: "Withdrawals recorded without signal are queued locally and synced automatically the moment connectivity returns."
	},
	{
		icon: Store,
		title: "Storefront & payments",
		desc: "A public storefront reads live combined stock and checks out through Paystack, with stock locked atomically at order time."
	}
];
var STEPS = [
	{
		n: "01",
		title: "Record",
		desc: "Imports and direct withdrawals are logged by the Owner/Admin against a specific warehouse."
	},
	{
		n: "02",
		title: "Request & approve",
		desc: "Staff submit a request with a receipt photo; stock only moves once it's approved."
	},
	{
		n: "03",
		title: "Track & reconcile",
		desc: "Alerts flag anomalies automatically; physical counts reconcile against the system record."
	},
	{
		n: "04",
		title: "Sell online",
		desc: "The same stock powers a public storefront with live availability and Paystack checkout."
	}
];
var NAV_LINKS = [{
	to: "/shop",
	label: "Shop",
	icon: ShoppingCart
}, {
	to: "/checkout",
	label: "Checkout",
	icon: CreditCard
}];
var PRODUCT_MENU = [
	{
		icon: LayoutDashboard,
		title: "Dashboard",
		desc: "One view of stock value and activity"
	},
	{
		icon: Warehouse,
		title: "Multi-warehouse",
		desc: "Control stock across locations"
	},
	{
		icon: Users,
		title: "Staff approvals",
		desc: "Requests reviewed before stock moves"
	},
	{
		icon: Bell,
		title: "Real-time alerts",
		desc: "Low-stock and unusual withdrawals"
	}
];
var WHY_MENU = [
	{
		icon: BookOpen,
		title: "Our story",
		desc: "The theft that started this project",
		href: "#story"
	},
	{
		icon: ShieldCheck,
		title: "How it works",
		desc: "From warehouse floor to ledger",
		href: "#how"
	},
	{
		icon: Store,
		title: "Live demo",
		desc: "See it running on your own stock",
		href: "#demo"
	}
];
var FOOTER_COLS = [
	{
		heading: "Product",
		links: [
			["Shop", "/shop"],
			["Checkout", "/checkout"],
			["Request a demo", "#demo"]
		]
	},
	{
		heading: "How it works",
		links: [
			["Record", "#how"],
			["Request & approve", "#how"],
			["Track & reconcile", "#how"]
		]
	},
	{
		heading: "Company",
		links: [["Why StockWise", "#story"], ["Contact", "#demo"]]
	}
];
function Blob({ className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `pointer-events-none absolute rounded-full blur-3xl ${className}`,
		"aria-hidden": "true"
	});
}
function DashboardMock() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border border-white/10 bg-[#171311] p-5 shadow-[0_30px_70px_-28px_rgba(0,0,0,0.5)]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-4 text-xs font-bold text-[#F4F1EA]",
				children: "Dashboard"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-[#211C18] p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] font-bold tracking-wide text-[#9A9384]",
								children: "TOTAL ITEMS"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-1 text-xl font-extrabold text-[#F8F6F0]",
								children: "8,214"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-1 text-[10px] font-semibold text-emerald-400",
								children: "+12% vs last month"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-primary p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] font-bold tracking-wide text-primary-foreground/70",
								children: "TOTAL VALUE"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-1 text-xl font-extrabold text-primary-foreground",
								children: "₦48.6M"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-1 text-[10px] font-semibold text-primary-foreground/70",
								children: "Updated just now"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-[#211C18] p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] font-bold tracking-wide text-[#9A9384]",
								children: "PENDING"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-1 text-xl font-extrabold text-[#F8F6F0]",
								children: "3"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-1 text-[10px] font-semibold text-[#9A9384]",
								children: "Staff requests"
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl bg-[#211C18] p-3.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mb-2.5 text-[10px] font-bold tracking-wide text-[#9A9384]",
					children: "WAREHOUSES"
				}), [
					["Lagos Mega-Hub", 78],
					["Ikeja Distribution", 80],
					["Port Harcourt Terminal", 76]
				].map(([name, pct]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-2.5 last:mb-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-1 flex justify-between text-[12px] text-[#E7E3D9]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: name }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[#9A9384]",
							children: [pct, "%"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-1.5 rounded-full bg-[#2E2823]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-full rounded-full bg-primary transition-all duration-700",
							style: { width: `${pct}%` }
						})
					})]
				}, name))]
			})
		]
	});
}
/** Zoho-style asymmetric feature section: big blob-backed headline on one
* side, a loose 2x2 grid of icon+heading+paragraph pairs on the other —
* no card borders, just breathing room. */
function FeatureSection({ eyebrow, title, items, blobClass, reverse = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:items-center ${reverse ? "lg:[direction:rtl]" : ""}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `relative ${reverse ? "lg:[direction:ltr]" : ""}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Blob, { className: blobClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs font-bold uppercase tracking-[0.14em] text-primary",
						children: eyebrow
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 text-3xl font-extrabold leading-tight text-foreground sm:text-4xl",
						children: title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-5 h-1 w-14 rounded-full bg-primary" })
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `grid gap-x-10 gap-y-9 sm:grid-cols-2 ${reverse ? "lg:[direction:ltr]" : ""}`,
			children: items.map(({ icon: Icon, title, desc }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
					className: "h-7 w-7 text-primary",
					strokeWidth: 1.75
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "mt-3 text-[15px] font-bold text-foreground",
					children: title
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1.5 text-sm leading-relaxed text-on-surface-variant",
					children: desc
				})
			] }, title))
		})]
	});
}
function NavDropdown({ label, items }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative hidden sm:block",
		onMouseEnter: () => setOpen(true),
		onMouseLeave: () => setOpen(false),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			className: "flex items-center gap-1 text-sm font-semibold text-foreground/80 transition hover:text-foreground",
			children: [
				label,
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}` })
			]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "absolute left-1/2 top-full w-[380px] -translate-x-1/2 pt-3",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-1 rounded-2xl border border-outline-variant bg-white p-3 shadow-2xl",
				children: items.map(({ icon: Icon, title, desc, href }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					href: href ?? "#",
					className: "group rounded-xl p-3 transition hover:bg-surface-container-low",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
							className: "h-5 w-5 text-primary",
							strokeWidth: 1.75
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 text-[13.5px] font-bold text-foreground",
							children: title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-0.5 text-xs leading-snug text-on-surface-variant",
							children: desc
						})
					]
				}, title))
			})
		})]
	});
}
function AboutPage() {
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		company: "",
		email: "",
		message: ""
	});
	const [submitted, setSubmitted] = (0, import_react.useState)(false);
	const [mobileOpen, setMobileOpen] = (0, import_react.useState)(false);
	function submit(e) {
		e.preventDefault();
		if (!form.name.trim() || !form.company.trim() || !form.email.trim() || !form.message.trim()) {
			toast.error("Please fill in every field so we know how to help.");
			return;
		}
		setSubmitted(true);
		toast.success("Thanks, we'll be in touch shortly.");
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-background",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-30 border-b border-outline-variant bg-background/95 backdrop-blur",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-10",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/",
							className: "flex items-center gap-2.5 text-lg font-extrabold text-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "h-6 w-6 text-primary" }), " StockWise"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hidden items-center gap-8 sm:flex",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavDropdown, {
									label: "Product",
									items: PRODUCT_MENU
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavDropdown, {
									label: "Why StockWise",
									items: WHY_MENU
								}),
								NAV_LINKS.map(({ to, label, icon: Icon }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to,
									className: "flex items-center gap-1.5 text-sm font-semibold text-foreground/80 transition hover:text-foreground",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4" }),
										" ",
										label
									]
								}, to)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#demo",
									className: "inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-gold transition hover:brightness-110",
									children: "Request a demo"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 sm:hidden",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: "#demo",
								className: "inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground",
								children: "Demo"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								"aria-label": "Toggle menu",
								onClick: () => setMobileOpen((v) => !v),
								className: "grid h-9 w-9 place-items-center rounded-lg border border-outline-variant text-foreground",
								children: mobileOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "h-5 w-5" })
							})]
						})
					]
				}), mobileOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-t border-outline-variant bg-background px-4 pb-5 pt-3 sm:hidden",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-1 mt-2 text-xs font-bold uppercase tracking-wide text-on-surface-variant",
							children: "Product"
						}),
						PRODUCT_MENU.map(({ icon: Icon, title, href }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: href ?? "#dashboard",
							onClick: () => setMobileOpen(false),
							className: "flex items-center gap-2.5 py-2.5 text-[15px] font-semibold text-foreground",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4 text-primary" }),
								" ",
								title
							]
						}, title)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-1 mt-3 text-xs font-bold uppercase tracking-wide text-on-surface-variant",
							children: "Why StockWise"
						}),
						WHY_MENU.map(({ icon: Icon, title, href }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href,
							onClick: () => setMobileOpen(false),
							className: "flex items-center gap-2.5 py-2.5 text-[15px] font-semibold text-foreground",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4 text-primary" }),
								" ",
								title
							]
						}, title)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-3 border-t border-outline-variant pt-3",
							children: NAV_LINKS.map(({ to, label, icon: Icon }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to,
								onClick: () => setMobileOpen(false),
								className: "flex items-center gap-2.5 py-2.5 text-[15px] font-semibold text-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4 text-primary" }),
									" ",
									label
								]
							}, to))
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative overflow-hidden bg-[#FBEAE0] px-4 pb-20 pt-12 sm:px-10",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative mx-auto max-w-6xl",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-3.5 py-1.5 text-xs font-semibold text-foreground/80",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-emerald-500" }), " Live system, built on real warehouse data"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
								className: "mt-5 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-[3.4rem]",
								children: ["Know exactly where every unit of stock went, and ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-primary",
									children: "who moved it."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-5 max-w-xl text-base leading-relaxed text-on-surface-variant",
								children: "StockWise gives import and distribution businesses a permanent, accountable record of every stock movement across every warehouse, built from a real case of warehouse theft that went undetected for months."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-7 flex flex-wrap gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#demo",
									className: "inline-flex h-12 items-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-gold transition hover:brightness-110",
									children: "Request a demo"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/shop",
									className: "inline-flex h-12 items-center gap-2 rounded-full border-2 border-foreground/80 px-6 text-sm font-bold text-foreground transition hover:bg-foreground hover:text-background",
									children: ["Visit the shop ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative mx-auto mt-14 max-w-6xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xl",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 border-b border-outline-variant bg-surface-container-low px-4 py-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-2.5 rounded-full bg-red-400" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-2.5 rounded-full bg-amber-400" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-2.5 rounded-full bg-emerald-400" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ml-3 rounded-full border border-outline-variant bg-white px-3 py-1 text-[11px] text-on-surface-variant",
										children: "stockwise.app/admin"
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "hidden w-14 flex-shrink-0 flex-col items-center gap-5 bg-[#171311] py-5 sm:flex",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "h-5 w-5 text-primary" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutDashboard, { className: "h-4 w-4 text-white/40" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Warehouse, { className: "h-4 w-4 text-white/40" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-4 w-4 text-white/40" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "h-4 w-4 text-white/40" })
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1 p-5 sm:p-7",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-sm font-bold text-foreground",
											children: "Dashboard"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl border border-outline-variant bg-white p-4 shadow-sm",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[10px] font-bold tracking-wide text-on-surface-variant",
															children: "TOTAL ITEMS"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1 text-2xl font-extrabold text-foreground",
															children: "8,214"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1 text-[11px] font-semibold text-emerald-600",
															children: "+12% vs last month"
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-primary p-4 shadow-sm",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[10px] font-bold tracking-wide text-primary-foreground/70",
															children: "TOTAL VALUE"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1 text-2xl font-extrabold text-primary-foreground",
															children: "₦48.6M"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1 text-[11px] font-semibold text-primary-foreground/70",
															children: "Updated just now"
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl border border-outline-variant bg-white p-4 shadow-sm",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[10px] font-bold tracking-wide text-on-surface-variant",
															children: "PENDING"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1 text-2xl font-extrabold text-foreground",
															children: "3"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1 text-[11px] font-semibold text-on-surface-variant",
															children: "Staff requests"
														})
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-4 rounded-xl border border-outline-variant bg-white p-4 shadow-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "mb-3 text-[10px] font-bold tracking-wide text-on-surface-variant",
												children: "WAREHOUSES"
											}), [
												["Lagos Mega-Hub", 78],
												["Ikeja Distribution", 80],
												["Port Harcourt Terminal", 76]
											].map(([name, pct]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mb-3 last:mb-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "mb-1 flex justify-between text-[12.5px] text-foreground",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: name }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-on-surface-variant",
														children: [pct, "%"]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-1.5 rounded-full bg-surface-container-low",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "h-full rounded-full bg-primary",
														style: { width: `${pct}%` }
													})
												})]
											}, name))]
										})
									]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute -bottom-12 right-4 hidden h-[360px] w-[176px] rounded-[34px] border-[7px] border-[#171311] bg-[#171311] shadow-2xl sm:block lg:right-10",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative h-full w-full overflow-hidden rounded-[27px] bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute left-1/2 top-0 z-10 h-5 w-20 -translate-x-1/2 rounded-b-xl bg-[#171311]" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "bg-[#171311] px-3 pb-2 pt-6 text-center text-[10px] font-bold text-white",
										children: "Dashboard"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 p-2.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg border border-outline-variant bg-white p-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[8px] font-bold text-on-surface-variant",
													children: "TOTAL ITEMS"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-base font-extrabold text-foreground",
													children: "8,214"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-primary p-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[8px] font-bold text-primary-foreground/70",
													children: "TOTAL VALUE"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-base font-extrabold text-primary-foreground",
													children: "₦48.6M"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg border border-outline-variant bg-white p-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[8px] font-bold text-on-surface-variant",
													children: "PENDING"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-base font-extrabold text-foreground",
													children: "3"
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute bottom-2 left-1/2 h-1 w-16 -translate-x-1/2 rounded-full bg-[#171311]/20" })
								]
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "relative mx-auto mt-24 grid max-w-6xl grid-cols-1 gap-6 border-t border-black/10 pt-8 sm:grid-cols-3 sm:mt-16",
						children: [
							["₦10M+", "Lost to one undetected warehouse theft: the case that started this project"],
							["0", "Edit or delete routes on the stock ledger: every movement is permanent, by design"],
							["17", "Real defects found and fixed through hands-on testing of the live system"]
						].map(([stat, desc]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-3xl font-extrabold text-primary",
							children: stat
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-1.5 text-sm text-on-surface-variant",
							children: desc
						})] }, stat))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						id: "demo",
						className: "relative mx-auto mt-16 max-w-2xl rounded-2xl border border-black/10 bg-white p-7 shadow-xl",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-lg font-bold text-foreground",
								children: "Request a demo"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-sm text-on-surface-variant",
								children: "Tell us about your warehouses, we'll set up a walkthrough with sample data modeled on how your business actually moves stock."
							}),
							submitted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-6 flex flex-col items-start gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-8 w-8 text-primary" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
										className: "text-base font-bold text-foreground",
										children: [
											"Thanks, ",
											form.name.split(" ")[0],
											"."
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-on-surface-variant",
										children: [
											"We've got your details for ",
											form.company,
											" and will reach out shortly."
										]
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: submit,
								className: "mt-5 grid gap-4 sm:grid-cols-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
										htmlFor: "name",
										children: "Full name"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										id: "name",
										required: true,
										value: form.name,
										onChange: (e) => setForm({
											...form,
											name: e.target.value
										}),
										placeholder: "Jane Doe",
										className: "mt-1.5 h-11"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
										htmlFor: "company",
										children: "Company"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										id: "company",
										required: true,
										value: form.company,
										onChange: (e) => setForm({
											...form,
											company: e.target.value
										}),
										placeholder: "Your business name",
										className: "mt-1.5 h-11"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
											htmlFor: "email",
											children: "Email"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											id: "email",
											type: "email",
											required: true,
											value: form.email,
											onChange: (e) => setForm({
												...form,
												email: e.target.value
											}),
											placeholder: "jane@company.com",
											className: "mt-1.5 h-11"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
											htmlFor: "msg",
											children: "Tell us about your warehouses"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
											id: "msg",
											required: true,
											rows: 3,
											value: form.message,
											onChange: (e) => setForm({
												...form,
												message: e.target.value
											}),
											placeholder: "Number of warehouses, current process, biggest pain point",
											className: "mt-1.5"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "sm:col-span-2",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "submit",
											className: "h-11 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground hover:brightness-110",
											children: "Request a demo"
										})
									})
								]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "overflow-hidden px-4 py-24 sm:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeatureSection, {
					eyebrow: "Run the business",
					title: "Manage every warehouse from one place",
					items: WAVE_A,
					blobClass: "-left-10 -top-10 h-64 w-64 bg-amber-100/70"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "overflow-hidden bg-surface-container-low px-4 py-24 sm:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeatureSection, {
					eyebrow: "Stay protected",
					title: "Built around accountability",
					items: WAVE_B,
					blobClass: "-right-10 -top-10 h-64 w-64 bg-primary/15",
					reverse: true
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "overflow-hidden px-4 py-24 sm:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Blob, { className: "-left-16 top-0 h-56 w-56 bg-amber-100/70" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs font-bold uppercase tracking-[0.14em] text-primary",
									children: "See it at a glance"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "mt-4 text-3xl font-extrabold leading-tight text-foreground sm:text-4xl",
									children: ["One dashboard. Every warehouse. ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-primary",
										children: "No surprises."
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-5 max-w-md text-[15px] leading-relaxed text-on-surface-variant",
									children: "Owners and admins get a single view of total stock value, pending staff requests, and recent activity across every warehouse the business runs, the same view that replaced a paper notebook for the business this was built for."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: "#demo",
									className: "mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-bold text-background transition hover:brightness-110",
									children: ["Talk to us about your warehouses ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })]
								})
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DashboardMock, {})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "story",
				className: "relative overflow-hidden bg-surface-container-low px-4 py-24 sm:px-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Blob, { className: "left-1/2 top-0 h-72 w-72 -translate-x-1/2 bg-primary/10" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative mx-auto max-w-3xl text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-bold uppercase tracking-[0.14em] text-primary",
							children: "Why this exists"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "mt-4 text-3xl font-extrabold leading-tight text-foreground sm:text-4xl",
							children: [
								"An apprentice stole over ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-primary",
									children: "₦10 million"
								}),
								" in stock before anyone noticed."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-5 text-[15px] leading-relaxed text-on-surface-variant",
							children: "There was no record precise enough to catch it early, or to prove afterward who was responsible. StockWise exists to close exactly that gap: a permanent log of every movement, a single authorized point of entry, and a staff approval workflow that makes quiet theft far harder to hide."
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				id: "how",
				className: "px-4 py-24 sm:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto max-w-6xl text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-bold uppercase tracking-[0.14em] text-primary",
							children: "How it works"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mx-auto mt-4 max-w-2xl text-3xl font-extrabold leading-tight text-foreground sm:text-4xl",
							children: "From warehouse floor to balance sheet, every step accounted for."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-14 grid gap-10 text-left sm:grid-cols-2 lg:grid-cols-4",
							children: STEPS.map(({ n, title, desc }, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-extrabold text-primary",
										children: n
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "mt-2.5 text-[15px] font-bold text-foreground",
										children: title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-sm leading-relaxed text-on-surface-variant",
										children: desc
									}),
									i < STEPS.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "absolute -right-5 top-1 hidden h-4 w-4 text-outline-variant lg:block" })
								]
							}, n))
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "bg-amber-50 px-4 py-14 sm:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 lg:flex-row lg:items-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "text-2xl font-extrabold leading-tight text-foreground sm:text-[28px]",
						children: ["See StockWise running on ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-primary",
							children: "your own stock."
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-shrink-0 flex-wrap gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: "#demo",
							className: "inline-flex h-12 items-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-gold transition hover:brightness-110",
							children: "Request a demo"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/shop",
							className: "inline-flex h-12 items-center gap-2 rounded-full border-2 border-foreground px-6 text-sm font-bold text-foreground transition hover:bg-foreground hover:text-background",
							children: ["Visit the shop ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "bg-[#171311] px-4 py-16 sm:px-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-lg font-extrabold text-[#F4F1EA]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "h-5 w-5 text-primary" }), " StockWise"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 max-w-[220px] text-sm leading-relaxed text-[#8A8376]",
						children: "Built on a real case of multi-warehouse import stock accountability."
					})] }), FOOTER_COLS.map((col) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-sm font-bold text-[#F4F1EA]",
						children: col.heading
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 flex flex-col gap-2.5",
						children: col.links.map(([label, href]) => href.startsWith("/") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: href,
							className: "text-sm text-[#9A9384] transition hover:text-[#F4F1EA]",
							children: label
						}, label) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href,
							className: "text-sm text-[#9A9384] transition hover:text-[#F4F1EA]",
							children: label
						}, label))
					})] }, col.heading))]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto mt-12 max-w-6xl border-t border-white/10 pt-6 text-xs text-[#6B6459]",
					children: "© 2026 StockWise · Lagos · Port Harcourt"
				})]
			})
		]
	});
}
//#endregion
export { AboutPage as component };
