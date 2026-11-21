import { i as require_react, r as require_jsx_runtime, s as __toESM } from "./useRouter-B7DIpJ03.js";
import { t as useQuery } from "./useQuery-kIhNBZ_p.js";
import { a as formatMoney, o as getCurrentUser, r as api } from "./api-u5osHFtK.js";
import { b as useQueryClient, o as toast } from "./router-BoFB7gWr.js";
import { t as Button } from "./button-9ECdD2f0.js";
import { t as Input } from "./input-DVR8_SEQ.js";
import { t as Label } from "./label-Cu0-nJIx.js";
import { t as Textarea } from "./textarea-DvbS4LXT.js";
import { t as createLucideIcon } from "./createLucideIcon-BLCh0J2P.js";
import { t as Plus } from "./plus-C8S9t6nB.js";
import { t as Trash2 } from "./trash-2-Dpd_x21J.js";
import { t as AdminLayout } from "./admin-layout-D2YlhSKH.js";
import { a as DialogHeader, i as DialogFooter, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CXvru-0z.js";
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Package = createLucideIcon("package", [
	["path", {
		d: "M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z",
		key: "1a0edw"
	}],
	["path", {
		d: "M12 22V12",
		key: "d0xqtd"
	}],
	["polyline", {
		points: "3.29 7 12 12 20.71 7",
		key: "ousv84"
	}],
	["path", {
		d: "m7.5 4.27 9 5.15",
		key: "1c824w"
	}]
]);
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pencil = createLucideIcon("pencil", [["path", {
	d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
	key: "1a8usu"
}], ["path", {
	d: "m15 5 4 4",
	key: "1mk7zo"
}]]);
/**
* @license lucide-react v0.575.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Upload = createLucideIcon("upload", [
	["path", {
		d: "M12 3v12",
		key: "1x0j5s"
	}],
	["path", {
		d: "m17 8-5-5-5 5",
		key: "7q97r8"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}]
]);
//#endregion
//#region src/routes/admin.products.tsx?tsr-split=component
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var emptyForm = {
	name: "",
	unit: "pc",
	price: "",
	category: "",
	description: "",
	image: "",
	lowStockThreshold: "100"
};
function ProductsPage() {
	const qc = useQueryClient();
	const { data: products = [] } = useQuery({
		queryKey: ["products"],
		queryFn: api.listProducts
	});
	const isOwner = getCurrentUser()?.role === "OWNER_ADMIN";
	const [open, setOpen] = (0, import_react.useState)(false);
	const [editingId, setEditingId] = (0, import_react.useState)(null);
	const [form, setForm] = (0, import_react.useState)(emptyForm);
	const fileRef = (0, import_react.useRef)(null);
	function openAddDialog() {
		setEditingId(null);
		setForm(emptyForm);
		setOpen(true);
	}
	function openEditDialog(p) {
		setEditingId(p.id);
		setForm({
			name: p.name,
			unit: p.unit,
			price: String(p.price),
			category: p.category,
			description: p.description,
			image: p.image,
			lowStockThreshold: String(p.lowStockThreshold)
		});
		setOpen(true);
	}
	async function save() {
		if (!form.name.trim() || !form.category.trim() || !form.price) {
			toast.error("Name, category and price are required");
			return;
		}
		const payload = {
			name: form.name.trim(),
			unit: form.unit,
			price: Number(form.price),
			category: form.category.trim(),
			description: form.description.trim(),
			image: form.image || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=70",
			lowStockThreshold: Number(form.lowStockThreshold) || 100
		};
		if (editingId) {
			await api.updateProduct(editingId, payload);
			toast.success("Product updated");
		} else {
			await api.addProduct(payload);
			toast.success("Product added");
		}
		setOpen(false);
		setForm(emptyForm);
		setEditingId(null);
		qc.invalidateQueries({ queryKey: ["products"] });
	}
	async function remove(p) {
		if (!window.confirm(`Delete "${p.name}"? This can't be undone.`)) return;
		try {
			await api.deleteProduct(p.id);
			toast.success("Product deleted");
			qc.invalidateQueries({ queryKey: ["products"] });
		} catch (e) {
			toast.error(e.message);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AdminLayout, {
		title: "Products",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 flex flex-wrap items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Product catalog shared with the storefront."
			}), isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
				open,
				onOpenChange: setOpen,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: openAddDialog,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "mr-1 h-4 w-4" }), " Add product"]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "max-w-lg",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: editingId ? "Edit product" : "New product" }) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Name" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.name,
										onChange: (e) => setForm({
											...form,
											name: e.target.value
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Category" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: form.category,
									onChange: (e) => setForm({
										...form,
										category: e.target.value
									}),
									placeholder: "Apparel"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Unit" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: form.unit,
									onChange: (e) => setForm({
										...form,
										unit: e.target.value
									}),
									placeholder: "pc / pair / kg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Price (₦)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									value: form.price,
									onChange: (e) => setForm({
										...form,
										price: e.target.value
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Low-stock threshold" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									value: form.lowStockThreshold,
									onChange: (e) => setForm({
										...form,
										lowStockThreshold: e.target.value
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Product photo (optional)" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 flex gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												value: form.image.startsWith("data:") ? "" : form.image,
												onChange: (e) => setForm({
													...form,
													image: e.target.value
												}),
												placeholder: "Paste an image URL…"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "outline",
												onClick: () => fileRef.current?.click(),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "mr-1 h-4 w-4" }), " Upload"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: fileRef,
											type: "file",
											accept: "image/*",
											className: "hidden",
											onChange: async (e) => {
												const file = e.target.files?.[0];
												e.target.value = "";
												if (!file) return;
												if (!file.type.startsWith("image/")) {
													toast.error("Please choose an image file");
													return;
												}
												if (file.size > 4194304) {
													toast.error("Image must be under 4MB");
													return;
												}
												const dataUrl = await new Promise((resolve, reject) => {
													const r = new FileReader();
													r.onload = () => resolve(String(r.result));
													r.onerror = () => reject(r.error);
													r.readAsDataURL(file);
												});
												setForm((f) => ({
													...f,
													image: dataUrl
												}));
												toast.success("Photo attached");
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-muted-foreground",
											children: "Paste a link, or upload straight from your phone or laptop."
										}),
										form.image && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-2 flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: form.image,
												alt: "Preview",
												className: "h-16 w-16 rounded-lg border object-cover"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												variant: "ghost",
												size: "sm",
												onClick: () => setForm((f) => ({
													...f,
													image: ""
												})),
												children: "Remove"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Description" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
										value: form.description,
										onChange: (e) => setForm({
											...form,
											description: e.target.value
										})
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogFooter, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: save,
							children: editingId ? "Save changes" : "Save product"
						}) })
					]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-3",
			children: products.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "overflow-hidden rounded-xl border bg-card shadow-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "aspect-[4/3] bg-muted",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: p.image,
						alt: p.name,
						className: "h-full w-full object-cover",
						loading: "lazy"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "h-3 w-3" }),
								" ",
								p.category
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-0.5 truncate font-semibold",
							children: p.name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-1 flex items-center justify-between text-sm",
							children: [isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold",
								children: formatMoney(p.price)
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-muted-foreground",
								children: ["per ", p.unit]
							})]
						}),
						isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								className: "flex-1",
								onClick: () => openEditDialog(p),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "mr-1 h-3 w-3" }), " Edit"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								className: "flex-1 text-destructive",
								onClick: () => remove(p),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "mr-1 h-3 w-3" }), " Delete"]
							})]
						})
					]
				})]
			}, p.id))
		})]
	});
}
//#endregion
export { ProductsPage as component };
