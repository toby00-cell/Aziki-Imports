import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { o as toast } from "./router-BoFB7gWr.js";
import { t as ShopLayout } from "./shop-layout-DpA7xCY7.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as Label } from "./label-Cu0-nJIx.js";
import { t as Textarea } from "./textarea-DvbS4LXT.js";
import { n as Bell, r as ArrowRight, t as Store } from "./store-COy7KT36.js";
import { t as CircleCheck } from "./circle-check-ByqvBFO2.js";
import { t as ShieldCheck } from "./shield-check-lrTQaEgO.js";
import { t as TrendingUp } from "./trending-up-BEaM2VAA.js";
import { t as Users } from "./users-C6mZ48rq.js";
import { t as Warehouse } from "./warehouse-DWEshlsI.js";
import { t as WifiOff } from "./wifi-off-DU6r-6xe.js";
//#region src/routes/about.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var FEATURES = [
	{
		icon: ShieldCheck,
		title: "Permanent transaction log",
		desc: "Every import, withdrawal, sale, and reconciliation is written as an immutable record. No route to edit or delete it exists — by design."
	},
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
		desc: "Low-stock and unusual-withdrawal alerts are generated from real thresholds and historical averages, not static placeholders."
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
function DashboardMock({ compact = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `rounded-2xl border border-outline-variant bg-[#171311] p-5 shadow-gold ${compact ? "max-w-sm" : ""}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-4 text-xs font-bold text-[#F4F1EA]",
				children: "Dashboard"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-3 grid grid-cols-3 gap-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-[#211C18] p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] font-bold tracking-wide text-[#9A9384]",
								children: "TOTAL ITEMS"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-display mt-1 text-xl font-extrabold text-[#F8F6F0]",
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
								className: "font-display mt-1 text-xl font-extrabold text-primary-foreground",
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
								className: "font-display mt-1 text-xl font-extrabold text-[#F8F6F0]",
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
function AboutPage() {
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		company: "",
		email: "",
		message: ""
	});
	const [submitted, setSubmitted] = (0, import_react.useState)(false);
	function submit(e) {
		e.preventDefault();
		if (!form.name.trim() || !form.company.trim() || !form.email.trim() || !form.message.trim()) {
			toast.error("Please fill in every field so we know how to help.");
			return;
		}
		setSubmitted(true);
		toast.success("Thanks — we'll be in touch shortly.");
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "-mx-4 -mt-2 space-y-20 pb-16 sm:-mx-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "bg-[#171311] px-4 pb-14 pt-10 sm:px-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-center lg:gap-14",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-bold uppercase tracking-[0.14em] text-primary",
							children: "Multi-warehouse stock management"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display mt-4 text-4xl font-extrabold leading-[1.1] text-[#F8F6F0] sm:text-5xl",
							children: "Know exactly where every unit of stock went, and who moved it."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-5 max-w-lg text-base leading-relaxed text-[#C9C3B5]",
							children: "StockWise gives import and distribution businesses a permanent, accountable record of every stock movement across every warehouse, built from a real case of warehouse theft that went undetected for months."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-8 flex flex-wrap gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: "#contact",
								className: "inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-gold transition hover:brightness-110",
								children: ["Request a demo ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/",
								className: "inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-6 text-sm font-bold text-[#F4F1EA] transition hover:border-white/50",
								children: "Visit the shop"
							})]
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hidden justify-self-end lg:block",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DashboardMock, {})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-6 border-t border-white/10 pt-8 sm:grid-cols-3",
					children: [
						["₦10M+", "Lost to one undetected warehouse theft: the case that started this project"],
						["0", "Edit or delete routes on the stock ledger: every movement is permanent, by design"],
						["17", "Real defects found and fixed through hands-on testing of the live system"]
					].map(([stat, desc]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "font-display text-3xl font-extrabold text-primary",
						children: stat
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1.5 text-sm text-[#9A9384]",
						children: desc
					})] }, stat))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "px-4 sm:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto max-w-6xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-bold uppercase tracking-[0.14em] text-primary",
							children: "Built around accountability"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display mt-3 max-w-xl text-3xl font-extrabold text-foreground",
							children: "Every feature exists to answer one question: who moved this stock, and why?"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
							children: FEATURES.map(({ icon: Icon, title, desc }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "group rounded-2xl border border-outline-variant bg-card p-6 shadow-soft transition hover:-translate-y-1 hover:shadow-card",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "mt-4 text-base font-bold text-foreground",
										children: title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-sm leading-relaxed text-on-surface-variant",
										children: desc
									})
								]
							}, title))
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "bg-surface-container-low px-4 py-16 sm:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-bold uppercase tracking-[0.14em] text-primary",
							children: "See it at a glance"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display mt-3 text-3xl font-extrabold text-foreground",
							children: "One dashboard. Every warehouse. No surprises."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 text-sm leading-relaxed text-on-surface-variant",
							children: "Owners and admins get a single view of total stock value, pending staff requests, and recent activity across every warehouse the business runs: the same view that replaced a paper notebook for the business this was built for."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: "#contact",
							className: "mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-bold text-background transition hover:brightness-110",
							children: ["Talk to us about your warehouses ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })]
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DashboardMock, {})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "px-4 sm:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto max-w-6xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-bold uppercase tracking-[0.14em] text-primary",
							children: "How it works"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display mt-3 text-3xl font-extrabold text-foreground",
							children: "From warehouse floor to balance sheet, every step accounted for."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4",
							children: STEPS.map(({ n, title, desc }, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "font-display text-sm font-extrabold text-primary",
										children: n
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "mt-2.5 text-base font-bold text-foreground",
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
				id: "contact",
				className: "bg-[#171311] px-4 py-16 sm:px-10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto grid max-w-6xl gap-12 lg:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-bold uppercase tracking-[0.14em] text-primary",
							children: "Let's talk"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display mt-3 text-3xl font-extrabold text-[#F8F6F0]",
							children: "See StockWise running on your own stock."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 max-w-md text-sm leading-relaxed text-[#C9C3B5]",
							children: "Tell us about your warehouses and we'll set up a walkthrough with sample data modeled on how your business actually moves stock."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-6 flex items-center gap-2 text-sm font-semibold text-[#C9C3B5]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-4 w-4 text-primary" }), " Built on a real multi-warehouse import business"]
						})
					] }), submitted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-start justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-8",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-8 w-8 text-primary" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "text-lg font-bold text-[#F8F6F0]",
								children: [
									"Thanks, ",
									form.name.split(" ")[0],
									"."
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm text-[#C9C3B5]",
								children: [
									"We've got your details for ",
									form.company,
									" and will reach out shortly."
								]
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: submit,
						className: "grid gap-4 sm:grid-cols-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "name",
								className: "text-[#E7E3D9]",
								children: "Full name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "name",
								required: true,
								value: form.name,
								onChange: (e) => setForm({
									...form,
									name: e.target.value
								}),
								className: "mt-1.5 h-11 border-white/15 bg-white/5 text-[#F4F1EA] placeholder:text-[#8A8376]"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "company",
								className: "text-[#E7E3D9]",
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
								className: "mt-1.5 h-11 border-white/15 bg-white/5 text-[#F4F1EA] placeholder:text-[#8A8376]"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
									htmlFor: "email",
									className: "text-[#E7E3D9]",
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
									className: "mt-1.5 h-11 border-white/15 bg-white/5 text-[#F4F1EA] placeholder:text-[#8A8376]"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
									htmlFor: "msg",
									className: "text-[#E7E3D9]",
									children: "Tell us about your warehouses"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
									id: "msg",
									required: true,
									rows: 4,
									value: form.message,
									onChange: (e) => setForm({
										...form,
										message: e.target.value
									}),
									placeholder: "Number of warehouses, current process, biggest pain point",
									className: "mt-1.5 border-white/15 bg-white/5 text-[#F4F1EA] placeholder:text-[#8A8376]"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "sm:col-span-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									className: "h-12 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground hover:brightness-110",
									children: "Request a demo"
								})
							})
						]
					})]
				})
			})
		]
	}) });
}
//#endregion
export { AboutPage as component };
