import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as useNavigate } from "./useNavigate-N2xMAteM.js";
import { c as isTrustedDevice, d as ownerBoundDevice, h as verifyLoginCode, m as startLogin, o as getCurrentUser, p as releaseOwnerDevice, s as getDeviceId } from "./api-u5osHFtK.js";
import { o as toast } from "./router-BoFB7gWr.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as Label } from "./label-Cu0-nJIx.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { t as ShieldCheck } from "./shield-check-lrTQaEgO.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var KeyRound = createLucideIcon("key-round", [["path", {
	d: "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",
	key: "1s6t7t"
}], ["circle", {
	cx: "16.5",
	cy: "7.5",
	r: ".5",
	fill: "currentColor",
	key: "w0ekpg"
}]]);
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Smartphone = createLucideIcon("smartphone", [["rect", {
	width: "14",
	height: "20",
	x: "5",
	y: "2",
	rx: "2",
	ry: "2",
	key: "1yt0o3"
}], ["path", {
	d: "M12 18h.01",
	key: "mhygvu"
}]]);
//#endregion
//#region src/routes/login.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function LoginPage() {
	const navigate = useNavigate();
	const [email, setEmail] = (0, import_react.useState)("owner@import.co");
	const [password, setPassword] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [challenge, setChallenge] = (0, import_react.useState)(null);
	const [code, setCode] = (0, import_react.useState)("");
	const [remember, setRemember] = (0, import_react.useState)(true);
	const [ownerLocked, setOwnerLocked] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const u = getCurrentUser();
		if (u) navigate({ to: u.role === "OWNER_ADMIN" ? "/admin" : "/admin/my" });
		const bound = ownerBoundDevice();
		setOwnerLocked(!!bound && bound !== getDeviceId());
	}, [navigate]);
	function go(user) {
		toast.success(`Welcome, ${user.name}`);
		navigate({ to: user.role === "OWNER_ADMIN" ? "/admin" : "/admin/my" });
	}
	async function beginLogin(em, pw) {
		setLoading(true);
		try {
			const ch = await startLogin(em, pw);
			if (isTrustedDevice(ch.userId)) {
				go(await verifyLoginCode(ch.challengeId, ch.devCode, true));
				return;
			}
			setChallenge(ch);
			setCode("");
			toast.info(`Verification code sent to ${ch.maskedEmail}`);
		} catch (err) {
			toast.error(err.message);
			const bound = ownerBoundDevice();
			setOwnerLocked(!!bound && bound !== getDeviceId());
		} finally {
			setLoading(false);
		}
	}
	async function submitCode(e) {
		e.preventDefault();
		if (!challenge) return;
		setLoading(true);
		try {
			go(await verifyLoginCode(challenge.challengeId, code, remember));
		} catch (err) {
			toast.error(err.message);
		} finally {
			setLoading(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid min-h-screen navy-dotted place-items-center p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-sm rounded-2xl bg-card p-8 text-card-foreground shadow-modal",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-6 flex flex-col items-center text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-12 w-12 place-items-center rounded-xl bg-primary text-primary-foreground",
						children: challenge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-6 w-6" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-6 w-6" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 text-lg font-bold text-foreground",
						children: "Aziki Imports"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs text-on-surface-variant",
						children: challenge ? "Two-factor verification" : "Stock system sign in"
					})
				]
			}), !challenge ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					action: "javascript:void(0)",
					onSubmit: (e) => {
						e.preventDefault();
						beginLogin(email, password);
					},
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "email",
							className: "text-xs font-semibold uppercase tracking-wider text-on-surface-variant",
							children: "Email"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "email",
							type: "email",
							value: email,
							onChange: (e) => setEmail(e.target.value),
							required: true,
							className: "mt-1 h-11"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "password",
							className: "text-xs font-semibold uppercase tracking-wider text-on-surface-variant",
							children: "Password"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "password",
							type: "password",
							value: password,
							onChange: (e) => setPassword(e.target.value),
							required: true,
							className: "mt-1 h-11"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							disabled: loading,
							className: "h-11 w-full bg-accent text-accent-foreground hover:brightness-110",
							children: loading ? "Checking…" : "Continue"
						})
					]
				}),
				ownerLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 rounded-lg bg-surface-container-low p-3 text-[11px] text-on-surface-variant",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-2 flex items-center gap-1.5 font-semibold text-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "h-3.5 w-3.5" }), " Owner access is locked to a registered device"]
						}),
						"This device is not the owner's registered device. Staff can still sign in here.",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								releaseOwnerDevice();
								setOwnerLocked(false);
								toast.success("Owner device registration cleared (demo)");
							},
							className: "mt-2 block font-semibold text-accent underline",
							children: "Reset owner device (demo)"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-center text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant",
							children: "Or quick sign in"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								disabled: loading || ownerLocked,
								onClick: () => {
									setEmail("owner@import.co");
									setPassword("owner-demo-pass");
									beginLogin("owner@import.co", "owner-demo-pass");
								},
								className: "h-11",
								children: "Owner"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								disabled: loading,
								onClick: () => {
									setEmail("staff@import.co");
									setPassword("staff-demo-pass");
									beginLogin("staff@import.co", "staff-demo-pass");
								},
								className: "h-11",
								children: "Staff"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-lg bg-surface-container-low p-3 text-[11px] text-on-surface-variant",
							children: "A 6-digit code is required on new devices."
						})
					]
				})
			] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				action: "javascript:void(0)",
				onSubmit: submitCode,
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg bg-surface-container-low p-3 text-[11px] text-on-surface-variant",
						children: [
							"We sent a 6-digit code to ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-foreground",
								children: challenge.maskedEmail
							}),
							".",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1",
								children: ["Demo code: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono font-bold text-foreground",
									children: challenge.devCode
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
						htmlFor: "code",
						className: "text-xs font-semibold uppercase tracking-wider text-on-surface-variant",
						children: "Verification code"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						id: "code",
						inputMode: "numeric",
						autoComplete: "one-time-code",
						maxLength: 6,
						value: code,
						onChange: (e) => setCode(e.target.value.replace(/\D/g, "")),
						required: true,
						className: "mt-1 h-12 text-center font-mono text-xl tracking-[0.4em]"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center gap-2 text-xs text-on-surface-variant",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: remember,
							onChange: (e) => setRemember(e.target.checked),
							className: "h-4 w-4 accent-current"
						}), "Remember this device"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						disabled: loading || code.length !== 6,
						className: "h-11 w-full bg-accent text-accent-foreground hover:brightness-110",
						children: loading ? "Verifying…" : "Verify & sign in"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "outline",
						className: "h-11 w-full",
						onClick: () => setChallenge(null),
						children: "Back"
					})
				]
			})]
		})
	});
}
//#endregion
export { LoginPage as component };
