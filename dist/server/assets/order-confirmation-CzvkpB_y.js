import { r as require_jsx_runtime } from "./useRouter-B7DIpJ03.js";
import { t as Link } from "./link-DAqats_L.js";
import { a as Route } from "./router-BoFB7gWr.js";
import { t as ShopLayout } from "./shop-layout-DpA7xCY7.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { t as CircleCheck } from "./circle-check-ByqvBFO2.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var BellRing = createLucideIcon("bell-ring", [
	["path", {
		d: "M10.268 21a2 2 0 0 0 3.464 0",
		key: "vwvbt9"
	}],
	["path", {
		d: "M22 8c0-2.3-.8-4.3-2-6",
		key: "5bb3ad"
	}],
	["path", {
		d: "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326",
		key: "11g9vi"
	}],
	["path", {
		d: "M4 2C2.8 3.7 2 5.7 2 8",
		key: "tap9e0"
	}]
]);
//#endregion
//#region src/routes/order-confirmation.tsx?tsr-split=component
var import_jsx_runtime = require_jsx_runtime();
function ConfirmationPage() {
	const { id } = Route.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-xl py-12 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "success-pop mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-gold",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-10 w-10" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl",
				children: "Thank you for your order"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-sm text-on-surface-variant",
				children: [id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					"Order reference ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "num-display font-bold text-foreground",
						children: ["#", id.toUpperCase()]
					}),
					". "
				] }) : null, "A confirmation has been sent to your email."]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex items-start gap-3 rounded-xl bg-card p-5 text-left shadow-soft",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "mt-0.5 h-5 w-5 shrink-0 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "font-bold",
						children: "The business owner has been notified"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-on-surface-variant",
						children: "Your items will be prepared for delivery shortly."
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-8",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					asChild: true,
					className: "min-h-12 w-full rounded-xl text-base font-bold shadow-gold sm:w-auto sm:px-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						children: "Continue shopping"
					})
				})
			})
		]
	}) });
}
//#endregion
export { ConfirmationPage as component };
