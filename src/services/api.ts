// Real API client for the Phase 2 backend. Every exported function here
// matches the exact name and signature the Phase 1 mock (services/api.ts)
// used to export — that was the whole point of keeping mock functions
// behind this one file: swapping the implementation should not require
// touching any route/component that imports from here.

export type Role = "OWNER_ADMIN" | "STAFF";
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  warehouseIds: string[];
}
export interface Warehouse { id: string; name: string; location: string }
export interface Product {
  id: string;
  name: string;
  unit: string;
  price: number;
  category: string;
  description: string;
  image: string;
  lowStockThreshold: number;
}
export interface Allocation { productId: string; warehouseId: string; quantity: number }
export interface ImportShipment {
  id: string; date: string; supplierRef: string; allocations: Allocation[]; recordedBy: string;
}
export interface StockTransaction {
  id: string;
  date: string;
  warehouseId: string;
  productId: string;
  direction: "IN" | "OUT";
  quantity: number;
  reason: string;
  source: "MANUAL" | "ONLINE_ORDER" | "IMPORT" | "STAFF_REQUEST";
  recordedBy: string | null;
  requestedBy?: string | null;
  approvedBy?: string | null;
  receiptImage?: string;
  requestId?: string;
}

export interface OrderItem { productId: string; quantity: number; price: number }
export type FulfillmentStatus = "PAID" | "PREPARING" | "READY" | "COMPLETED";
export const FULFILLMENT_FLOW: FulfillmentStatus[] = ["PAID", "PREPARING", "READY", "COMPLETED"];
export const FULFILLMENT_LABEL: Record<FulfillmentStatus, string> = {
  PAID: "Paid", PREPARING: "Preparing", READY: "Ready for pickup / shipped", COMPLETED: "Completed",
};
export interface Order {
  id: string; date: string; customerName: string; phone: string; email: string; address: string;
  items: OrderItem[]; total: number; paymentStatus: "PENDING" | "PAID" | "FAILED"; fulfillmentStatus: FulfillmentStatus;
}
export interface Reconciliation {
  id: string; date: string; warehouseId: string; productId: string;
  systemQty: number; countedQty: number; variance: number; note: string; recordedBy: string;
}
export type WithdrawalRequestStatus = "PENDING" | "APPROVED" | "REJECTED";
export interface WithdrawalRequest {
  id: string; date: string; warehouseId: string; productId: string; quantity: number; reason: string;
  receiptImage: string; requestedBy: string; status: WithdrawalRequestStatus;
  decidedBy?: string | null; decisionNote?: string | null;
}
export interface Notification {
  id: string;
  type: "ORDER" | "LOW_STOCK" | "UNUSUAL" | "REQUEST" | "REQUEST_APPROVED" | "REQUEST_REJECTED";
  message: string; read: boolean; timestamp: string;
}
export interface Alert {
  id: string; type: "LOW_STOCK" | "UNUSUAL_WITHDRAWAL"; message: string;
  warehouseId?: string; productId?: string; timestamp: string; reviewed: boolean;
}
export interface LoginChallenge {
  challengeId: string; userId: string; name: string; role: Role;
  maskedEmail: string; devCode: string; expiresAt: string;
}

// ---- API base + auth plumbing ----
const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4001";
const AUTH_KEY = "import_app_auth"; // now stores { user, token }
const DEVICE_KEY = "import_app_device_id";

function ls(): Storage | null { return typeof window === "undefined" ? null : window.localStorage; }

export function getDeviceId(): string {
  const s = ls();
  if (!s) return "server";
  let id = s.getItem(DEVICE_KEY);
  if (!id) { id = "dev_" + Math.random().toString(36).slice(2, 10); s.setItem(DEVICE_KEY, id); }
  return id;
}

function getToken(): string | null {
  const raw = ls()?.getItem(AUTH_KEY);
  if (!raw) return null;
  try { return (JSON.parse(raw) as { token: string }).token; } catch { return null; }
}

export function getCurrentUser(): User | null {
  const raw = ls()?.getItem(AUTH_KEY);
  if (!raw) return null;
  try { return (JSON.parse(raw) as { user: User }).user; } catch { return null; }
}

export function logout() { ls()?.removeItem(AUTH_KEY); }

// NOTE: real device-binding state now lives server-side (User.ownerDeviceId,
// TrustedDevice table), not in localStorage. ownerBoundDevice() can't
// answer synchronously from a fresh page load anymore — but login.tsx's
// existing catch-block logic checks it right after a failed login attempt,
// so we track whether the LAST startLogin call hit the server's lock
// response and answer that specific case correctly.
let lastAttemptWasLocked = false;
export function ownerBoundDevice(): string | null { return lastAttemptWasLocked ? "server-locked" : null; }
export function releaseOwnerDevice() {
  throw new Error(
    "Device reset isn't available yet — this now requires clearing the record " +
    "server-side (a proper reset flow with identity verification is a Phase 2 TODO, " +
    "not yet built). Contact whoever manages the database directly for now."
  );
}

class ApiError extends Error {
  locked?: boolean;
  constructor(message: string, locked?: boolean) { super(message); this.locked = locked; }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error || `Request failed (${res.status})`, body.locked);
  return body as T;
}
const get = <T,>(path: string) => request<T>(path);
const post = <T,>(path: string, data?: unknown) => request<T>(path, { method: "POST", body: data ? JSON.stringify(data) : undefined });
const put = <T,>(path: string, data?: unknown) => request<T>(path, { method: "PUT", body: data ? JSON.stringify(data) : undefined });

// The real backend decides device-trust server-side and, when trusted,
// skips straight to a token — a different shape than the mock's flow,
// where the CLIENT decided trust (via isTrustedDevice) after getting a
// challenge back. To keep login.tsx's calling convention unchanged, we
// bridge the two: a trusted response is wrapped in a synthetic challenge
// so the existing isTrustedDevice → verifyLoginCode flow still works,
// completing instantly without a second network round-trip.
let pendingTrustedLogin: { userId: string; token: string; user: User } | null = null;

export function isTrustedDevice(userId: string): boolean {
  return pendingTrustedLogin?.userId === userId;
}

export async function startLogin(email: string, password: string): Promise<LoginChallenge> {
  const deviceId = getDeviceId();
  lastAttemptWasLocked = false;
  let res: any;
  try {
    res = await post<any>("/api/auth/start-login", { email, password, deviceId });
  } catch (e) {
    if (e instanceof ApiError && e.locked) lastAttemptWasLocked = true;
    throw e;
  }
  if (res.trusted) {
    pendingTrustedLogin = { userId: res.user.id, token: res.token, user: { ...res.user, warehouseIds: res.user.warehouseIds || [] } };
    return {
      challengeId: "trusted", userId: res.user.id, name: res.user.name, role: res.user.role,
      maskedEmail: "", devCode: "", expiresAt: new Date(Date.now() + 60000).toISOString(),
    };
  }
  pendingTrustedLogin = null;
  return { ...res, userId: res.userId ?? "", name: res.name ?? "" };
}

export async function verifyLoginCode(challengeId: string, code: string, rememberDevice = true): Promise<User> {
  if (challengeId === "trusted" && pendingTrustedLogin) {
    const { token, user } = pendingTrustedLogin;
    pendingTrustedLogin = null;
    ls()?.setItem(AUTH_KEY, JSON.stringify({ user, token }));
    return user;
  }
  const deviceId = getDeviceId();
  const res = await post<{ token: string; user: User }>("/api/auth/verify-code", { challengeId, code, deviceId, rememberDevice });
  const user = { ...res.user, warehouseIds: (res.user.warehouseIds || []) as string[] };
  ls()?.setItem(AUTH_KEY, JSON.stringify({ user, token: res.token }));
  return user;
}

export async function login(email: string, password: string): Promise<User> {
  const ch = await startLogin(email, password);
  if (isTrustedDevice(ch.userId)) return verifyLoginCode(ch.challengeId, ch.devCode, true);
  throw Object.assign(new Error("Verification code required"), { challenge: ch });
}

// ---- Local name-lookup cache, so nameOf.* can stay synchronous like the
// mock's did (many components call it inline during render). Populated by
// whichever list calls have already run; falls back to the raw id, same
// graceful-degradation behavior the mock had. ----
const cache = { warehouses: new Map<string, string>(), products: new Map<string, string>(), users: new Map<string, string>() };

export const nameOf = {
  warehouse: (id: string) => cache.warehouses.get(id) || id,
  product: (id: string) => cache.products.get(id) || id,
  user: (id: string | null) => (id ? cache.users.get(id) || id : "System"),
};

// Same normalization issue as allTransactions: the requests endpoints
// include nested requestedBy/decidedBy user objects (to populate names),
// but the WithdrawalRequest interface promises plain id strings, matching
// what the mock always returned and what components expect.
function normalizeRequest(r: any): WithdrawalRequest {
  if (r.requestedBy?.id) cache.users.set(r.requestedById ?? r.requestedBy.id, r.requestedBy.name);
  if (r.decidedBy?.id) cache.users.set(r.decidedById ?? r.decidedBy.id, r.decidedBy.name);
  if (r.warehouse) cache.warehouses.set(r.warehouseId, r.warehouse.name);
  if (r.product) cache.products.set(r.productId, r.product.name);
  return {
    ...r,
    requestedBy: r.requestedById ?? (typeof r.requestedBy === "string" ? r.requestedBy : r.requestedBy?.id) ?? null,
    decidedBy: r.decidedById ?? (typeof r.decidedBy === "string" ? r.decidedBy : r.decidedBy?.id) ?? null,
  };
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
export function relTime(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
}
export function formatMoney(kobo: number) { return "₦" + (kobo / 100).toLocaleString(undefined, { minimumFractionDigits: 2 }); }

export const api = {
  // ---- Catalog ----
  listProducts: async () => {
    const rows = await get<Product[]>("/api/products");
    rows.forEach(p => cache.products.set(p.id, p.name));
    return rows;
  },
  getProduct: async (id: string) => (await api.listProducts()).find(p => p.id === id) || null,
  addProduct: (p: Omit<Product, "id">) => post<Product>("/api/products", p),
  updateProduct: (id: string, p: Omit<Product, "id">) => put<Product>(`/api/products/${id}`, p),
  deleteProduct: (id: string) => request<{ ok: true }>(`/api/products/${id}`, { method: "DELETE" }),

  publicStockStatus: (productId: string) =>
    get<{ status: "IN" | "LOW" | "OUT" }>(`/api/orders/public/stock-status/${productId}`).then(r => r.status),
  checkStockAvailability: (items: { productId: string; quantity: number }[]) =>
    post<{ ok: boolean; shortfalls: { productId: string; name: string; requested: number; available: number }[] }>(
      "/api/orders/check-availability", { items }
    ),

  listWarehouses: async () => {
    const rows = await get<Warehouse[]>("/api/warehouses");
    rows.forEach(w => cache.warehouses.set(w.id, w.name));
    return rows;
  },
  getWarehouse: async (id: string) => (await api.listWarehouses()).find(w => w.id === id) || null,
  addWarehouse: (name: string, location: string) => post<Warehouse>("/api/warehouses", { name, location }),

  warehouseInventory: (warehouseId: string) =>
    get<{ product: Product; quantity: number }[]>(`/api/warehouses/${warehouseId}/inventory`),
  warehouseSummary: () =>
    get<{ warehouse: Warehouse; productCount: number; totalUnits: number }[]>("/api/warehouses-summary"),
  totalStock: async () => (await api.warehouseSummary()).reduce((s, w) => s + w.totalUnits, 0),

  // ---- Transactions ----
  currentStock: (warehouseId: string, productId: string) =>
    get<{ quantity: number }>(`/api/transactions/current-stock?warehouseId=${warehouseId}&productId=${productId}`).then(r => r.quantity),

  recordWithdrawal: (warehouseId: string, productId: string, quantity: number, reason: string, _userId: string) =>
    post<{ transaction: StockTransaction; newLevel: number }>("/api/transactions/withdrawals", { warehouseId, productId, quantity, reason }),

  recordImport: (supplierRef: string, allocs: Allocation[], _userId: string) =>
    post<ImportShipment>("/api/transactions/imports", { supplierRef, allocations: allocs }),

  allTransactions: async () => {
    const rows = await get<any[]>("/api/transactions");
    rows.forEach(t => {
      if (t.warehouse) cache.warehouses.set(t.warehouseId, t.warehouse.name);
      if (t.product) cache.products.set(t.productId, t.product.name);
      if (t.recordedBy) cache.users.set(t.recordedById, t.recordedBy.name);
      if (t.requestedBy) cache.users.set(t.requestedById, t.requestedBy.name);
      if (t.approvedBy) cache.users.set(t.approvedById, t.approvedBy.name);
    });
    // Normalize: the interface promises recordedBy/requestedBy/approvedBy as
    // plain id strings (matching the mock's shape, and what components like
    // nameOf.user() expect) — the raw response has them as nested objects
    // (needed above just to populate the name cache), so flatten them here.
    return rows.map(t => ({
      ...t,
      recordedBy: t.recordedById ?? null,
      requestedBy: t.requestedById ?? null,
      approvedBy: t.approvedById ?? null,
    })) as StockTransaction[];
  },
  recentTransactions: async (n = 10) => (await api.allTransactions()).slice(0, n),

  // ---- Alerts ----
  listAlerts: () => get<Alert[]>("/api/alerts"),
  markAlertReviewed: (id: string) => post<{ ok: true }>(`/api/alerts/${id}/review`),

  // ---- Notifications ----
  listNotifications: () => get<Notification[]>("/api/notifications"),
  notificationsFor: (_user: User) => api.listNotifications(), // server already scopes by role/user
  markNotificationRead: (id: string) => post<{ ok: true }>(`/api/notifications/${id}/read`),

  // ---- Withdrawal requests ----
  submitWithdrawalRequest: async (input: { warehouseId: string; productId: string; quantity: number; reason: string; receiptImage: string; requestedBy: string }) => {
    const row = await post<any>("/api/requests", input);
    return normalizeRequest(row);
  },
  listMyWithdrawalRequests: (_userId: string) => get<WithdrawalRequest[]>("/api/requests/mine"),
  listPendingWithdrawalRequests: async () => {
    const rows = await get<any[]>("/api/requests/pending");
    return rows.map(normalizeRequest);
  },
  listAllWithdrawalRequests: async () => {
    const rows = await get<any[]>("/api/requests");
    return rows.map(normalizeRequest);
  },
  approveWithdrawalRequest: (id: string, _ownerId: string) =>
    post<{ transaction: StockTransaction; newLevel: number }>(`/api/requests/${id}/approve`),
  rejectWithdrawalRequest: (id: string, _ownerId: string, note: string) =>
    post<{ ok: true }>(`/api/requests/${id}/reject`, { note }),

  // ---- Staff ----
  listStaff: async () => {
    const rows = await get<any[]>("/api/staff");
    rows.forEach(s => cache.users.set(s.id, s.name));
    return rows.map(s => ({ ...s, role: "STAFF" as const, warehouseIds: s.warehouses.map((w: Warehouse) => w.id) })) as User[];
  },
  addStaff: (name: string, email: string, warehouseIds: string[], password = "changeme123") =>
    post<User>("/api/staff", { name, email, password, warehouseIds }),
  updateStaffWarehouses: (userId: string, warehouseIds: string[]) =>
    put<{ ok: true }>(`/api/staff/${userId}/warehouses`, { warehouseIds }),

  // ---- Orders / storefront ----
  listOrders: () => get<Order[]>("/api/orders"),
  getOrder: async (id: string) => (await api.listOrders()).find(o => o.id === id) || null,
  updateOrderFulfillment: (_id: string, _status: FulfillmentStatus) => {
    // TODO Phase 2: no fulfillment-status update endpoint built yet.
    throw new Error("Updating order fulfillment status isn't wired up to the backend yet.");
  },
  placeOrder: (order: Omit<Order, "id" | "date" | "paymentStatus" | "fulfillmentStatus">) =>
    post<Order>("/api/orders", order),
  verifyPayment: (orderId: string, reference: string) =>
    post<Order>(`/api/orders/${orderId}/verify-payment`, { reference }),

  // ---- Reconciliation ----
  listReconciliations: () => get<Reconciliation[]>("/api/reconciliation"),
  recordReconciliation: (warehouseId: string, productId: string, countedQty: number, note: string, _userId: string) =>
    post<Reconciliation>("/api/reconciliation", { warehouseId, productId, countedQty, note }),

  // ---- Analytics ----
  // TODO Phase 2: these three still compute client-side from already-fetched
  // transactions/orders, same as the mock did — no dedicated backend
  // analytics endpoints exist yet. Fine for current data volumes; would need
  // real aggregation queries before this scales much further.
  stockMovementByDay: async (days = 14) => {
    const transactions = await api.allTransactions();
    const buckets: { date: string; in: number; out: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      buckets.push({ date: d.toISOString().slice(0, 10), in: 0, out: 0 });
    }
    transactions.forEach(t => {
      const key = t.date.slice(0, 10);
      const b = buckets.find(x => x.date === key);
      if (b) b[t.direction === "IN" ? "in" : "out"] += t.quantity;
    });
    return buckets;
  },
  bestSellingProducts: async () => {
    const [orders, transactions] = await Promise.all([api.listOrders(), api.allTransactions()]);
    const totals: Record<string, number> = {};
    orders.forEach(o => o.items.forEach(i => { totals[i.productId] = (totals[i.productId] || 0) + i.quantity; }));
    transactions.filter(t => t.source === "ONLINE_ORDER").forEach(t => {
      totals[t.productId] = Math.max(totals[t.productId] || 0, t.quantity);
    });
    return Object.entries(totals)
      .map(([productId, qty]) => ({ productId, name: nameOf.product(productId), quantity: qty }))
      .sort((a, b) => b.quantity - a.quantity);
  },
  warehouseValueBreakdown: async () => {
    const [warehouses] = await Promise.all([api.listWarehouses()]);
    const rows = await Promise.all(warehouses.map(async w => {
      const inv = await api.warehouseInventory(w.id);
      let units = 0, value = 0;
      inv.forEach(row => { units += row.quantity; value += row.quantity * row.product.price; });
      return { warehouseId: w.id, name: w.name, units, value };
    }));
    return rows;
  },
};