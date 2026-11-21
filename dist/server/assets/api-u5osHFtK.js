//#region src/services/api.ts
var FULFILLMENT_FLOW = [
	"PAID",
	"PREPARING",
	"READY",
	"COMPLETED"
];
var FULFILLMENT_LABEL = {
	PAID: "Paid",
	PREPARING: "Preparing",
	READY: "Ready for pickup / shipped",
	COMPLETED: "Completed"
};
var API_BASE = "https://aziki-imports.onrender.com";
var AUTH_KEY = "import_app_auth";
var DEVICE_KEY = "import_app_device_id";
function ls() {
	return typeof window === "undefined" ? null : window.localStorage;
}
function getDeviceId() {
	const s = ls();
	if (!s) return "server";
	let id = s.getItem(DEVICE_KEY);
	if (!id) {
		id = "dev_" + Math.random().toString(36).slice(2, 10);
		s.setItem(DEVICE_KEY, id);
	}
	return id;
}
function getToken() {
	const raw = ls()?.getItem(AUTH_KEY);
	if (!raw) return null;
	try {
		return JSON.parse(raw).token;
	} catch {
		return null;
	}
}
function getCurrentUser() {
	const raw = ls()?.getItem(AUTH_KEY);
	if (!raw) return null;
	try {
		return JSON.parse(raw).user;
	} catch {
		return null;
	}
}
function logout() {
	ls()?.removeItem(AUTH_KEY);
}
var lastAttemptWasLocked = false;
function ownerBoundDevice() {
	return lastAttemptWasLocked ? "server-locked" : null;
}
function releaseOwnerDevice() {
	throw new Error("Device reset isn't available yet — this now requires clearing the record server-side (a proper reset flow with identity verification is a Phase 2 TODO, not yet built). Contact whoever manages the database directly for now.");
}
var ApiError = class extends Error {
	locked;
	constructor(message, locked) {
		super(message);
		this.locked = locked;
	}
};
async function request(path, options = {}) {
	const token = getToken();
	const res = await fetch(`${API_BASE}${path}`, {
		...options,
		headers: {
			"Content-Type": "application/json",
			...token ? { Authorization: `Bearer ${token}` } : {},
			...options.headers || {}
		}
	});
	const body = await res.json().catch(() => ({}));
	if (!res.ok) throw new ApiError(body.error || `Request failed (${res.status})`, body.locked);
	return body;
}
var get = (path) => request(path);
var post = (path, data) => request(path, {
	method: "POST",
	body: data ? JSON.stringify(data) : void 0
});
var put = (path, data) => request(path, {
	method: "PUT",
	body: data ? JSON.stringify(data) : void 0
});
var pendingTrustedLogin = null;
function isTrustedDevice(userId) {
	return pendingTrustedLogin?.userId === userId;
}
async function startLogin(email, password) {
	const deviceId = getDeviceId();
	lastAttemptWasLocked = false;
	let res;
	try {
		res = await post("/api/auth/start-login", {
			email,
			password,
			deviceId
		});
	} catch (e) {
		if (e instanceof ApiError && e.locked) lastAttemptWasLocked = true;
		throw e;
	}
	if (res.trusted) {
		pendingTrustedLogin = {
			userId: res.user.id,
			token: res.token,
			user: {
				...res.user,
				warehouseIds: res.user.warehouseIds || []
			}
		};
		return {
			challengeId: "trusted",
			userId: res.user.id,
			name: res.user.name,
			role: res.user.role,
			maskedEmail: "",
			devCode: "",
			expiresAt: new Date(Date.now() + 6e4).toISOString()
		};
	}
	pendingTrustedLogin = null;
	return {
		...res,
		userId: res.userId ?? "",
		name: res.name ?? ""
	};
}
async function verifyLoginCode(challengeId, code, rememberDevice = true) {
	if (challengeId === "trusted" && pendingTrustedLogin) {
		const { token, user } = pendingTrustedLogin;
		pendingTrustedLogin = null;
		ls()?.setItem(AUTH_KEY, JSON.stringify({
			user,
			token
		}));
		return user;
	}
	const res = await post("/api/auth/verify-code", {
		challengeId,
		code,
		deviceId: getDeviceId(),
		rememberDevice
	});
	const user = {
		...res.user,
		warehouseIds: res.user.warehouseIds || []
	};
	ls()?.setItem(AUTH_KEY, JSON.stringify({
		user,
		token: res.token
	}));
	return user;
}
var cache = {
	warehouses: /* @__PURE__ */ new Map(),
	products: /* @__PURE__ */ new Map(),
	users: /* @__PURE__ */ new Map()
};
var nameOf = {
	warehouse: (id) => cache.warehouses.get(id) || id,
	product: (id) => cache.products.get(id) || id,
	user: (id) => id ? cache.users.get(id) || id : "System"
};
function normalizeRequest(r) {
	if (r.requestedBy?.id) cache.users.set(r.requestedById ?? r.requestedBy.id, r.requestedBy.name);
	if (r.decidedBy?.id) cache.users.set(r.decidedById ?? r.decidedBy.id, r.decidedBy.name);
	if (r.warehouse) cache.warehouses.set(r.warehouseId, r.warehouse.name);
	if (r.product) cache.products.set(r.productId, r.product.name);
	return {
		...r,
		requestedBy: r.requestedById ?? (typeof r.requestedBy === "string" ? r.requestedBy : r.requestedBy?.id) ?? null,
		decidedBy: r.decidedById ?? (typeof r.decidedBy === "string" ? r.decidedBy : r.decidedBy?.id) ?? null
	};
}
function formatDate(iso) {
	return new Date(iso).toLocaleString(void 0, {
		dateStyle: "medium",
		timeStyle: "short"
	});
}
function relTime(iso) {
	const diff = (Date.now() - new Date(iso).getTime()) / 1e3;
	if (diff < 60) return "just now";
	if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
	if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
	return `${Math.floor(diff / 86400)}d ago`;
}
function formatMoney(kobo) {
	return "₦" + (kobo / 100).toLocaleString(void 0, { minimumFractionDigits: 2 });
}
var api = {
	listProducts: async () => {
		const rows = await get("/api/products");
		rows.forEach((p) => cache.products.set(p.id, p.name));
		return rows;
	},
	getProduct: async (id) => (await api.listProducts()).find((p) => p.id === id) || null,
	addProduct: (p) => post("/api/products", p),
	updateProduct: (id, p) => put(`/api/products/${id}`, p),
	deleteProduct: (id) => request(`/api/products/${id}`, { method: "DELETE" }),
	publicStockStatus: (productId) => get(`/api/orders/public/stock-status/${productId}`).then((r) => r.status),
	checkStockAvailability: (items) => post("/api/orders/check-availability", { items }),
	listWarehouses: async () => {
		const rows = await get("/api/warehouses");
		rows.forEach((w) => cache.warehouses.set(w.id, w.name));
		return rows;
	},
	getWarehouse: async (id) => (await api.listWarehouses()).find((w) => w.id === id) || null,
	addWarehouse: (name, location) => post("/api/warehouses", {
		name,
		location
	}),
	warehouseInventory: (warehouseId) => get(`/api/warehouses/${warehouseId}/inventory`),
	warehouseSummary: () => get("/api/warehouses-summary"),
	totalStock: async () => (await api.warehouseSummary()).reduce((s, w) => s + w.totalUnits, 0),
	currentStock: (warehouseId, productId) => get(`/api/transactions/current-stock?warehouseId=${warehouseId}&productId=${productId}`).then((r) => r.quantity),
	recordWithdrawal: (warehouseId, productId, quantity, reason, _userId) => post("/api/transactions/withdrawals", {
		warehouseId,
		productId,
		quantity,
		reason
	}),
	recordImport: (supplierRef, allocs, _userId) => post("/api/transactions/imports", {
		supplierRef,
		allocations: allocs
	}),
	allTransactions: async () => {
		const rows = await get("/api/transactions");
		rows.forEach((t) => {
			if (t.warehouse) cache.warehouses.set(t.warehouseId, t.warehouse.name);
			if (t.product) cache.products.set(t.productId, t.product.name);
			if (t.recordedBy) cache.users.set(t.recordedById, t.recordedBy.name);
			if (t.requestedBy) cache.users.set(t.requestedById, t.requestedBy.name);
			if (t.approvedBy) cache.users.set(t.approvedById, t.approvedBy.name);
		});
		return rows.map((t) => ({
			...t,
			recordedBy: t.recordedById ?? null,
			requestedBy: t.requestedById ?? null,
			approvedBy: t.approvedById ?? null
		}));
	},
	recentTransactions: async (n = 10) => (await api.allTransactions()).slice(0, n),
	listAlerts: () => get("/api/alerts"),
	markAlertReviewed: (id) => post(`/api/alerts/${id}/review`),
	listNotifications: () => get("/api/notifications"),
	notificationsFor: (_user) => api.listNotifications(),
	markNotificationRead: (id) => post(`/api/notifications/${id}/read`),
	submitWithdrawalRequest: async (input) => {
		return normalizeRequest(await post("/api/requests", input));
	},
	listMyWithdrawalRequests: (_userId) => get("/api/requests/mine"),
	listPendingWithdrawalRequests: async () => {
		return (await get("/api/requests/pending")).map(normalizeRequest);
	},
	listAllWithdrawalRequests: async () => {
		return (await get("/api/requests")).map(normalizeRequest);
	},
	approveWithdrawalRequest: (id, _ownerId) => post(`/api/requests/${id}/approve`),
	rejectWithdrawalRequest: (id, _ownerId, note) => post(`/api/requests/${id}/reject`, { note }),
	listStaff: async () => {
		const rows = await get("/api/staff");
		rows.forEach((s) => cache.users.set(s.id, s.name));
		return rows.map((s) => ({
			...s,
			role: "STAFF",
			warehouseIds: s.warehouses.map((w) => w.id)
		}));
	},
	addStaff: (name, email, warehouseIds, password = "changeme123") => post("/api/staff", {
		name,
		email,
		password,
		warehouseIds
	}),
	updateStaffWarehouses: (userId, warehouseIds) => put(`/api/staff/${userId}/warehouses`, { warehouseIds }),
	listOrders: () => get("/api/orders"),
	getOrder: async (id) => (await api.listOrders()).find((o) => o.id === id) || null,
	updateOrderFulfillment: (_id, _status) => {
		throw new Error("Updating order fulfillment status isn't wired up to the backend yet.");
	},
	placeOrder: (order) => post("/api/orders", order),
	verifyPayment: (orderId, reference) => post(`/api/orders/${orderId}/verify-payment`, { reference }),
	listReconciliations: () => get("/api/reconciliation"),
	recordReconciliation: (warehouseId, productId, countedQty, note, _userId) => post("/api/reconciliation", {
		warehouseId,
		productId,
		countedQty,
		note
	}),
	stockMovementByDay: async (days = 14) => {
		const transactions = await api.allTransactions();
		const buckets = [];
		for (let i = days - 1; i >= 0; i--) {
			const d = /* @__PURE__ */ new Date(Date.now() - i * 864e5);
			buckets.push({
				date: d.toISOString().slice(0, 10),
				in: 0,
				out: 0
			});
		}
		transactions.forEach((t) => {
			const key = t.date.slice(0, 10);
			const b = buckets.find((x) => x.date === key);
			if (b) b[t.direction === "IN" ? "in" : "out"] += t.quantity;
		});
		return buckets;
	},
	bestSellingProducts: async () => {
		const [orders, transactions] = await Promise.all([api.listOrders(), api.allTransactions()]);
		const totals = {};
		orders.forEach((o) => o.items.forEach((i) => {
			totals[i.productId] = (totals[i.productId] || 0) + i.quantity;
		}));
		transactions.filter((t) => t.source === "ONLINE_ORDER").forEach((t) => {
			totals[t.productId] = Math.max(totals[t.productId] || 0, t.quantity);
		});
		return Object.entries(totals).map(([productId, qty]) => ({
			productId,
			name: nameOf.product(productId),
			quantity: qty
		})).sort((a, b) => b.quantity - a.quantity);
	},
	warehouseValueBreakdown: async () => {
		const [warehouses] = await Promise.all([api.listWarehouses()]);
		return await Promise.all(warehouses.map(async (w) => {
			const inv = await api.warehouseInventory(w.id);
			let units = 0, value = 0;
			inv.forEach((row) => {
				units += row.quantity;
				value += row.quantity * row.product.price;
			});
			return {
				warehouseId: w.id,
				name: w.name,
				units,
				value
			};
		}));
	}
};
//#endregion
export { formatMoney as a, isTrustedDevice as c, ownerBoundDevice as d, relTime as f, verifyLoginCode as h, formatDate as i, logout as l, startLogin as m, FULFILLMENT_LABEL as n, getCurrentUser as o, releaseOwnerDevice as p, api as r, getDeviceId as s, FULFILLMENT_FLOW as t, nameOf as u };
