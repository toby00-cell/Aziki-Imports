// Client for the StockWise Laravel API. Names and shapes of the stock
// functions match what the screens already used, so only the screens for
// orders, items, website and payments are new.

export type Role = "OWNER_ADMIN" | "MANAGER" | "STAFF";
export const isManager = (u: { role: Role } | null | undefined) => !!u && u.role !== "STAFF";
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  warehouseIds: string[];
  businessId?: string;
  businesses?: { id: string; name: string; role: Role }[];
}
export interface Warehouse { id: string; name: string; location: string }
export interface Product {
  id: string;
  name: string;
  unit: string;
  price: number;
  costPrice?: number | null;
  wholesalePrice?: number | null;
  expiresOn?: string | null;
  sku?: string | null;
  category: string;
  description: string;
  image: string;
  lowStockThreshold: number;
  published?: boolean;
  listingId?: string | null;
  size?: string | null;
  colour?: string | null;
  colourHex?: string | null;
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

export interface OrderItem { productId: string; name: string; quantity: number; price: number; madeToOrder: boolean }
export type FulfillmentStatus = "NEW" | "PAID" | "PREPARING" | "READY" | "COMPLETED";
export const FULFILLMENT_LABEL: Record<FulfillmentStatus, string> = {
  NEW: "New", PAID: "Paid", PREPARING: "Preparing", READY: "Ready", COMPLETED: "Completed",
};
export interface Order {
  id: string; number: string; date: string; customerName: string; phone: string; email: string | null; address: string | null;
  paymentMethod: "ONLINE" | "ON_DELIVERY"; paymentStatus: "PENDING" | "PAID" | "FAILED";
  fulfillmentStatus: FulfillmentStatus; deliveryType: "PICKUP" | "DELIVERY"; deliveryArea: string | null;
  subtotal: number; deliveryFee: number; total: number; note: string | null; stockIssue: boolean;
  holdExpired: boolean; cancelled: boolean; cancelReason: string | null; items: OrderItem[];
  refundNeeded?: boolean;
}
export interface DeliveryArea { id: string; name: string; fee: number }
export interface Store {
  slug: string; name: string; template: string; accent: string; announcement: string | null;
  bannerTitle: string | null; bannerText: string | null; banner: string | null; logo: string | null;
  whatsapp: string | null; whatsappEnabled: boolean; phone: string | null; address: string | null; hours: string | null;
  deliveryInfo: string | null; returnsInfo: string | null;
  pickupEnabled: boolean; payOnDelivery: boolean; deliveryAreas: DeliveryArea[];
  payout: { bankName: string; accountName: string; last4: string } | null; onlinePayments: boolean;
  published: boolean; addressLocked: boolean; url: string; saved?: boolean; previewUrl?: string | null;
  templates?: { id: string; name: string; accent: string }[];
}
export type StoreInput = Omit<Store, "banner" | "logo" | "deliveryAreas" | "payout" | "onlinePayments" | "published" | "addressLocked" | "url" | "saved" | "previewUrl" | "templates" | "pickupEnabled" | "payOnDelivery">;
export interface Variant extends Product { stock: number }
export interface Item {
  id: string; name: string; slug: string; category: string; description: string; details: string;
  condition: "NEW" | "UK_USED" | "USED" | "REFURBISHED" | null; warranty: string | null;
  fulfilment: "IN_STOCK" | "MADE_TO_ORDER"; leadDays: number | null; visible: boolean;
  variants: Variant[]; photos: { id: string; url: string; colour: string | null; position: number; width: number; height: number }[];
}
export interface ItemInput {
  name: string; category: string; description: string; details: string; condition: Item["condition"];
  warranty: string | null; fulfilment: Item["fulfilment"]; leadDays: number | null; visible: boolean;
}
export interface VariantInput { productId?: string | null; size?: string | null; colour?: string | null; colourHex?: string | null; price?: number; sku?: string | null; published?: boolean }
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
  type: "ORDER" | "LOW_STOCK" | "UNUSUAL" | "REQUEST" | "REQUEST_APPROVED" | "REQUEST_REJECTED" | "WATCH" | "SUMMARY" | "BILLING" | "INVOICE" | "CASH" | "TAX";
  message: string; read: boolean; timestamp: string;
}
export interface Alert {
  id: string; type: "LOW_STOCK" | "UNUSUAL_WITHDRAWAL"; message: string;
  warehouseId?: string; productId?: string; timestamp: string; reviewed: boolean;
}
export interface LoginChallenge {
  challengeId: string; userId: string; name: string; role: Role;
  maskedEmail: string; expiresAt: string;
}

// ---- API base + auth plumbing ----
const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const AUTH_KEY = "stockwise_auth"; // now stores { user, token }
const DEVICE_KEY = "stockwise_device_id";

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

export function logout() {
  const token = getToken();
  ls()?.removeItem(AUTH_KEY);
  if (token) fetch(`${API_BASE}/api/auth/logout`, { method: "POST", headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }).catch(() => {});
}

// The server decides whether an owner may sign in from this device. When it
// refuses, we remember that so the sign-in page can explain.
let lastAttemptWasLocked = false;
export function ownerBoundDevice(): string | null { return lastAttemptWasLocked ? "server-locked" : null; }

class ApiError extends Error {
  locked?: boolean;
  upgrade?: boolean; // the plan doesn't allow this: offer the plans page
  constructor(message: string, locked?: boolean, upgrade?: boolean) { super(message); this.locked = locked; this.upgrade = upgrade; }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(isForm ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && token && !path.startsWith("/api/auth/")) {
    ls()?.removeItem(AUTH_KEY);
    if (typeof window !== "undefined") window.location.assign("/login");
  }
  if (!res.ok) {
    const firstError = body.errors ? (Object.values(body.errors)[0] as string[] | undefined)?.[0] : undefined;
    throw new ApiError(body.error || firstError || body.message || `Request failed (${res.status})`, body.locked, body.upgrade === true);
  }
  return body as T;
}
const get = <T,>(path: string) => request<T>(path);
const post = <T,>(path: string, data?: unknown) => request<T>(path, { method: "POST", body: data ? JSON.stringify(data) : undefined });
const del = <T,>(path: string) => request<T>(path, { method: "DELETE" });
const put = <T,>(path: string, data?: unknown) => request<T>(path, { method: "PUT", body: data ? JSON.stringify(data) : undefined });

export type InvoiceState = "DRAFT" | "SENT" | "PART_PAID" | "OVERDUE" | "PAID" | "VOID";
export interface InvoiceLine { id?: string; productId: string | null; description: string; quantity: number; unitPrice: number; total?: number }
export interface InvoicePayment { id: string; amount: number; method: string; status: string; paidOn: string | null; note: string | null }
export interface Invoice {
  id: string; number: string | null; status: "DRAFT" | "SENT" | "VOID"; state: InvoiceState;
  customerId: string | null; customerName: string; customerPhone: string | null; customerEmail: string | null; customerAddress: string | null;
  subtotal: number; discount: number; vatRateBp: number; vatAmount: number; total: number; paid: number; balance: number;
  dueDate: string | null; note: string | null; stockOut: boolean; warehouseId: string | null; createdAt: string; sentAt: string | null;
  paidAt: string | null; voidReason: string | null; url: string | null; items?: InvoiceLine[]; payments?: InvoicePayment[];
}
export interface InvoiceSummary { owed: number; overdue: number; overdueCount: number; paidThisMonth: number; drafts: number }
export interface InvoiceInput {
  customerId?: string | null; customerName?: string; customerPhone?: string; customerEmail?: string; customerAddress?: string;
  dueDate?: string | null; note?: string; discount?: number; vat?: boolean; stockOut?: boolean; warehouseId?: string | null;
  lines: { productId?: string | null; description?: string; quantity: number; unitPrice: number }[];
  send?: boolean; payment?: { method: string };
}
export interface Customer { id: string; name: string; company: string | null; phone: string | null; email: string | null; address: string | null; owes: number }
export interface InvoiceSettings {
  prefix: string; nextNumber: number; businessName: string | null; address: string | null; phone: string | null; email: string | null;
  taxId: string | null; bankName: string | null; accountName: string | null; accountNumber: string | null;
  vatRateBp: number; vatDefault: boolean; dueDays: number; terms: string | null;
}

export interface ActivityItem { id: string; type: string; summary: string; amount: number | null; watch: boolean; ref: string | null; userId: string | null; userName: string | null; at: string }
export interface DaySummary { date: string; sales: number; salesTotal: number; cashIn: number; cashInHand: number; owed: number; overdue: number; orders: number; voids: number; flagged: number; lowStock: number }
export interface StaffRow { userId: string; name: string; sales: number; salesTotal: number; payments: number; paymentsTotal: number; voids: number; withdrawals: number; priceChanges: number; logins: number; flagged: number }
export interface Preset { key: string; label: string; expiry: boolean; units: string[]; categories: string[] }
export interface BusinessTypeInfo { type: string | null; preset: Preset | null; options: Preset[] }
export interface ExpiringItem { id: string; name: string; unit: string; quantity: number; expiresOn: string; daysLeft: number }
export interface RestockItem {
  id: string; name: string; unit: string; category: string; onHand: number; sold: number; perWeek: number;
  daysLeft: number | null; runsOutOn: string | null; suggested: number; cost: number | null; orderCost: number | null; tiedUp: number | null;
  status: "OUT" | "ORDER_NOW" | "ORDER_SOON" | "OK" | "SLOW" | "TOO_MUCH"; trend: "UP" | "DOWN" | null; lastSoldAt: string | null; lowConfidence: boolean;
}
export interface RestockReport {
  summary: { windowDays: number; leadDays: number; coverDays: number; tiedUp: number; withoutCost: number; stuckTiedUp: number; stuckCount: number; urgentCount: number; toOrderCount: number; orderCost: number };
  items: RestockItem[];
}
export interface ExpenseRow { id: string; spentOn: string; amount: number; category: string; payee: string | null; note: string | null; fromBill: boolean }
export interface ExpenseList { month: string; items: ExpenseRow[]; total: number; categories: string[] }
export interface BillRow { id: string; payee: string; description: string | null; kind: "SUPPLIER" | "RENT" | "OTHER"; amount: number; dueOn: string; repeat: "WEEKLY" | "MONTHLY" | "YEARLY" | null; paidOn: string | null; overdue?: boolean }
export interface BillList { open: BillRow[]; paid: BillRow[]; totalOpen: number }
export interface MoneySettings { cashOnHand: number | null; asOf: string | null; minCash: number; stale: boolean }
export interface MonthSummary { month: string; sales: number; invoiced: number; orders: number; costOfGoods: number; costUnknownLines: number; expenses: number; expensesByCategory: Record<string, number>; profit: number; owedToYou: number; youOwe: number }
export type Forecast =
  | { ready: false; reason: "CASH" }
  | { ready: true; cash: number; asOf: string | null; minCash: number; level: "OK" | "TIGHT" | "SHORT"; on: string | null; inDays: number | null;
      lowest: { amount: number; date: string }; days: { date: string; expected: number; cautious: number }[];
      next30: { salesIn: number; invoicesIn: number; billsOut: number; runningOut: number };
      owedToYou: number; owedOverdue: number; youOwe: number; youOweOverdue: number; basis: { salesPerDay: number; spendPerDay: number; salesDays: number; spendDays: number }; notes: string[] };
export interface TaxProfile { structure: "SOLE" | "COMPANY"; vatRegistered: boolean; paysStaff: boolean; withholds: boolean; yearEndMonth: number }
export interface TaxDeadline { key: string; title: string; detail: string; date: string; planBy: string; daysLeft: number; filed: boolean; weekend: boolean }
export interface TaxItem { key: string; title: string; detail: string; auto: boolean; done: boolean; doneOn: string | null; link: string | null }
export interface TaxReport {
  asOf: string; rulesCheckedOn: string; profile: TaxProfile | null; checklist: TaxItem[]; deadlines: TaxDeadline[];
  turnover: { last12Months: number; smallBusinessLimit: number; otherVatLimit: number; withinSmallBusinessLimit: boolean; percentOfLimit: number };
  sources: { title: string; url: string }[];
}
export interface MonthlyReport {
  month: string; label: string; generatedAt: string;
  summary: MonthSummary & { vatCollected: number; invoiceCount: number; orderCount: number; expenseCount: number };
  received: { method: string; total: number; count: number }[];
  invoices: unknown[]; expenses: unknown[]; owed: { balance: number }[]; bills: unknown[]; truncated: boolean; notes: string[];
}
export interface AccountantLink { id: string; label: string; expiresAt: string | null; active: boolean; revoked: boolean; lastViewedAt: string | null; views: number; createdAt: string; url?: string }
export interface VisitorReport {
  days: number; visitors: number; views: number; unknownPlace: number;
  daily: { day: string; visitors: number; views: number }[];
  places: { country: string | null; region: string | null; city: string | null; lat: number; lng: number; visitors: number }[];
  countries: { code: string; visitors: number }[];
  sources: { name: string; visitors: number }[];
  devices: { name: "MOBILE" | "DESKTOP"; visitors: number }[];
}
export interface ReferralSummary { code: string; link: string; days: number; joined: number; rewarded: number; daysEarned: number; people: { name: string; status: "JOINED" | "PAID" | "VOID"; at: string }[] }
export interface MonitorSettings { discountPercent: number; bigAmount: number; opens: string; closes: string; afterHours: boolean; dailySummary: boolean }

export interface Billing {
  plan: "FREE" | "STARTER" | "BUSINESS"; planName: string;
  status: "FREE" | "TRIALING" | "TRIAL_ENDED" | "ACTIVE" | "PAST_DUE" | "GRACE" | "EXPIRED" | "COMPLIMENTARY";
  endsAt: string | null; interval: "MONTHLY" | "YEARLY" | null; autoRenew: boolean; canPay: boolean;
  card: { last4: string | null; brand: string | null } | null;
  usage: { key: string; label: string; used: number; limit: number | null }[];
  plans: { id: "FREE" | "STARTER" | "BUSINESS"; name: string; limits: { warehouses: number | null; users: number | null; products: number | null };
    allTemplates: boolean; badge: boolean; requests: boolean; advanced: boolean; monthly: number; yearly: number }[];
  payments: { reference: string; plan: string; interval: string; amount: number; paidAt: string }[];
}

export interface Challenge { challengeId: string; maskedEmail: string; expiresAt: string }
export type SignIn = { trusted: true; user: User } | { trusted: false; challenge: Challenge };

function keep(res: { token: string; user: User }): User {
  const user = { ...res.user, warehouseIds: (res.user.warehouseIds || []) as string[] };
  ls()?.setItem(AUTH_KEY, JSON.stringify({ user, token: res.token }));
  return user;
}

export async function startLogin(email: string, password: string): Promise<SignIn> {
  lastAttemptWasLocked = false;
  try {
    const res = await post<any>("/api/auth/start-login", { email, password, deviceId: getDeviceId() });
    if (res.trusted) return { trusted: true, user: keep(res) };
    return { trusted: false, challenge: res };
  } catch (e) {
    if (e instanceof ApiError && e.locked) lastAttemptWasLocked = true;
    throw e;
  }
}

export async function registerAccount(input: { name: string; businessName: string; email: string; password: string; ref?: string; businessType?: string }): Promise<Challenge> {
  return post<Challenge>("/api/auth/register", { ...input, deviceId: getDeviceId() });
}

export async function verifyLoginCode(challengeId: string, code: string, rememberDevice = true): Promise<User> {
  return keep(await post<{ token: string; user: User }>("/api/auth/verify-code", { challengeId, code, deviceId: getDeviceId(), rememberDevice }));
}

export const acceptInvite = (token: string, name: string, password: string) =>
  post<{ ok: true }>("/api/invites/accept", { token, name, password });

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
  addProduct: (p: Partial<Product> & { name: string; category: string; price: number }) => post<Product>("/api/products", p),
  updateProduct: (id: string, p: Partial<Product> & { name: string; category: string; price: number }) => put<Product>(`/api/products/${id}`, p),
  deleteProduct: (id: string) => request<{ ok: true }>(`/api/products/${id}`, { method: "DELETE" }),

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
  listMyWithdrawalRequests: async (_userId: string) => (await get<any[]>("/api/requests/mine")).map(normalizeRequest),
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

  // ---- Team ----
  listStaff: async () => {
    const rows = await get<any[]>("/api/staff");
    rows.forEach(s => cache.users.set(s.id, s.name));
    return rows.map(s => ({ ...s, warehouseIds: s.warehouses.map((w: Warehouse) => w.id) })) as (User & { warehouseIds: string[]; lastActiveAt: string | null })[];
  },
  inviteMember: (email: string, role: "MANAGER" | "STAFF", warehouseIds: string[]) =>
    post<{ ok: true }>("/api/invites", { email, role, warehouseIds }),
  updateStaffWarehouses: (userId: string, warehouseIds: string[]) =>
    put<{ ok: true }>(`/api/staff/${userId}/warehouses`, { warehouseIds }),
  removeMember: (userId: string) => del<{ ok: true }>(`/api/staff/${userId}`),
  listInvites: () => get<{ id: string; email: string; role: "MANAGER" | "STAFF"; expiresAt: string }[]>("/api/invites"),
  revokeInvite: (id: string) => del<{ ok: true }>(`/api/invites/${id}`),
  setMemberRole: (userId: string, role: "MANAGER" | "STAFF", warehouseIds: string[] = []) =>
    put<{ ok: true }>(`/api/staff/${userId}/role`, { role, warehouseIds }),

  // ---- Orders ----
  listOrders: (status?: FulfillmentStatus) => get<Order[]>(`/api/orders${status ? `?status=${status}` : ""}`),
  getOrder: (id: string) => get<Order>(`/api/orders/${id}`),
  setOrderStatus: (id: string, status: "PREPARING" | "READY" | "COMPLETED") => post<Order>(`/api/orders/${id}/status`, { status }),
  markOrderPaid: (id: string) => post<Order>(`/api/orders/${id}/paid`),
  cancelOrder: (id: string, reason: string) => post<Order>(`/api/orders/${id}/cancel`, { reason }),

  // ---- Website ----
  getStore: () => get<Store>("/api/store"),
  saveStore: (changes: Partial<StoreInput>) => put<Store>("/api/store", changes),
  publishStore: () => post<Store>("/api/store/publish"),
  unpublishStore: () => post<Store>("/api/store/unpublish"),
  uploadStoreImage: (kind: "logo" | "banner", file: File) => {
    const form = new FormData(); form.append("photo", file);
    return post<Store>(`/api/store/images/${kind}`, form);
  },
  removeStoreImage: (kind: "logo" | "banner") => del<Store>(`/api/store/images/${kind}`),

  // ---- Delivery and payments ----
  saveDelivery: (input: { pickupEnabled: boolean; payOnDelivery: boolean; areas: { name: string; fee: number }[] }) =>
    put<Store>("/api/store/delivery", input),
  listBanks: () => get<{ code: string; name: string }[]>("/api/store/banks"),
  resolveAccount: (bankCode: string, accountNumber: string) =>
    post<{ accountName: string }>("/api/store/payout/resolve", { bankCode, accountNumber }),
  savePayout: (input: { bankCode: string; accountNumber: string; password: string }) => put<Store>("/api/store/payout", input),

  // ---- Invoices ----
  listInvoices: (state?: string, q?: string) => get<{ summary: InvoiceSummary; invoices: Invoice[] }>(
    `/api/invoices?${new URLSearchParams({ ...(state ? { state } : {}), ...(q ? { q } : {}) })}`),
  getInvoice: (id: string) => get<Invoice>(`/api/invoices/${id}`),
  createInvoice: (data: InvoiceInput) => post<Invoice>("/api/invoices", data),
  updateInvoice: (id: string, data: Partial<InvoiceInput>) => put<Invoice>(`/api/invoices/${id}`, data),
  deleteInvoice: (id: string) => del<{ ok: boolean }>(`/api/invoices/${id}`),
  sendInvoice: (id: string) => post<Invoice>(`/api/invoices/${id}/send`),
  voidInvoice: (id: string, reason: string) => post<Invoice>(`/api/invoices/${id}/void`, { reason }),
  payInvoice: (id: string, data: { amount: number; method: string; note?: string }) => post<Invoice>(`/api/invoices/${id}/payments`, data),
  removeInvoicePayment: (id: string, paymentId: string) => del<Invoice>(`/api/invoices/${id}/payments/${paymentId}`),
  emailInvoice: (id: string) => post<{ ok: boolean }>(`/api/invoices/${id}/email`),
  listCustomers: (q?: string) => get<Customer[]>(`/api/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  saveCustomer: (data: Partial<Customer> & { name: string }, id?: string) => id ? put<Customer>(`/api/customers/${id}`, data) : post<Customer>("/api/customers", data),
  deleteCustomer: (id: string) => del<{ ok: boolean }>(`/api/customers/${id}`),
  getInvoiceSettings: () => get<InvoiceSettings>("/api/invoice-settings"),
  saveInvoiceSettings: (data: Partial<InvoiceSettings>) => put<InvoiceSettings>("/api/invoice-settings", data),

  getBusinessType: () => get<BusinessTypeInfo>("/api/business-type"),
  setBusinessType: (type: string) => put<BusinessTypeInfo>("/api/business-type", { type }),
  expiringProducts: (days = 60) => get<ExpiringItem[]>(`/api/products/expiring?days=${days}`),
  getRestock: (lead: number, cover: number) => get<RestockReport>(`/api/restock?lead=${lead}&cover=${cover}`),
  getExpenses: (month: string) => get<ExpenseList>(`/api/expenses?month=${month}`),
  addExpense: (d: { amount: number; category: string; spentOn: string; payee?: string; note?: string }) => post<ExpenseRow>("/api/expenses", d),
  deleteExpense: (id: string) => del<{ ok: true }>(`/api/expenses/${id}`),
  getBills: () => get<BillList>("/api/bills"),
  addBill: (d: { payee: string; kind: string; amount: number; dueOn: string; repeat?: string | null; description?: string }) => post<BillRow>("/api/bills", d),
  deleteBill: (id: string) => del<{ ok: true }>(`/api/bills/${id}`),
  payBill: (b: BillRow, amount?: number) => post<{ bill: BillRow; expense: ExpenseRow }>(`/api/bills/${b.id}/pay`, { dueOn: b.dueOn, ...(amount ? { amount } : {}) }),
  getMonthSummary: (month: string) => get<MonthSummary>(`/api/money/summary?month=${month}`),
  getMoneySettings: () => get<MoneySettings>("/api/money/settings"),
  saveMoneySettings: (d: { cashOnHand?: number; minCash?: number }) => put<MoneySettings>("/api/money/settings", d),
  getTax: () => get<TaxReport>("/api/tax"),
  saveTaxProfile: (d: TaxProfile) => put<TaxReport>("/api/tax/profile", d),
  checkTax: (key: string, done: boolean) => post<TaxReport>("/api/tax/check", { key, done }),
  getReport: (month: string) => get<MonthlyReport>(`/api/report?month=${month}`),
  openReport: (month: string) => post<{ url: string; expiresAt: string }>("/api/report/open", { month }),
  downloadReportCsv: async (month: string) => {
    const res = await fetch(`${API_BASE}/api/report/csv?month=${month}`, { headers: { Authorization: `Bearer ${getToken() ?? ""}` } });
    if (!res.ok) throw new Error(res.status === 402 ? "Monthly reports are on the Starter and Business plans." : "Could not download the report. Try again.");
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url; a.download = `report-${month}.csv`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
  getAccountantLinks: () => get<{ items: AccountantLink[] }>("/api/accountant-links"),
  addAccountantLink: (d: { label: string; days?: number | null }) => post<AccountantLink>("/api/accountant-links", d),
  revokeAccountantLink: (id: string) => del<AccountantLink>(`/api/accountant-links/${id}`),
  getForecast: () => get<Forecast>("/api/money/forecast"),
  getVisitors: (days: 7 | 30 | 90) => get<VisitorReport>(`/api/visitors?days=${days}`),
  getReferral: () => get<ReferralSummary>("/api/referral"),

  // ---- Owner monitoring ----
  activityFeed: (opts: { type?: string; user?: string; watch?: boolean; before?: string; date?: string } = {}) => {
    const q = new URLSearchParams();
    if (opts.type) q.set("type", opts.type);
    if (opts.user) q.set("user", opts.user);
    if (opts.watch) q.set("watch", "1");
    if (opts.before) q.set("before", opts.before);
    if (opts.date) q.set("date", opts.date);
    return get<{ items: ActivityItem[]; more: boolean }>(`/api/monitor/feed?${q}`);
  },
  daySummary: (date?: string) => get<DaySummary>(`/api/monitor/summary${date ? `?date=${date}` : ""}`),
  staffReport: (from?: string, to?: string) => get<StaffRow[]>(`/api/monitor/staff?${new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) })}`),
  getMonitorSettings: () => get<MonitorSettings>("/api/monitor/settings"),
  saveMonitorSettings: (data: Partial<MonitorSettings>) => put<MonitorSettings>("/api/monitor/settings", data),

  // ---- Plan and billing (owner) ----
  getBilling: () => get<Billing>("/api/billing"),
  startCheckout: (plan: "STARTER" | "BUSINESS", interval: "MONTHLY" | "YEARLY") => post<{ url: string }>("/api/billing/checkout", { plan, interval }),
  confirmPayment: (reference: string) => post<Billing & { paid: boolean }>("/api/billing/confirm", { reference }),
  setAutoRenew: (enabled: boolean) => post<Billing>("/api/billing/auto-renew", { enabled }),

  // ---- Items shown on the website ----
  listItems: () => get<Item[]>("/api/listings"),
  getItem: (id: string) => get<Item>(`/api/listings/${id}`),
  createItem: (input: ItemInput & { variants: VariantInput[] }) => post<Item>("/api/listings", input),
  updateItem: (id: string, input: Partial<ItemInput>) => put<Item>(`/api/listings/${id}`, input),
  deleteItem: (id: string) => del<{ ok: true }>(`/api/listings/${id}`),
  addVariant: (id: string, v: VariantInput) => post<Item>(`/api/listings/${id}/variants`, v),
  updateVariant: (id: string, productId: string, v: Partial<VariantInput>) => put<Item>(`/api/listings/${id}/variants/${productId}`, v),
  removeVariant: (id: string, productId: string) => del<Item>(`/api/listings/${id}/variants/${productId}`),
  addPhoto: (id: string, file: File, colour?: string) => {
    const form = new FormData(); form.append("photo", file); if (colour) form.append("colour", colour);
    return post<Item>(`/api/listings/${id}/photos`, form);
  },
  orderPhotos: (id: string, photoIds: string[]) => put<Item>(`/api/listings/${id}/photos/order`, { photoIds }),
  removePhoto: (id: string, photoId: string) => del<Item>(`/api/listings/${id}/photos/${photoId}`),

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
    const orders = (await api.listOrders()).filter(o => !o.cancelled && o.items.length);
    const totals = new Map<string, { name: string; quantity: number }>();
    orders.forEach(o => o.items.forEach(i => {
      const row = totals.get(i.productId) ?? { name: i.name, quantity: 0 };
      row.quantity += i.quantity; totals.set(i.productId, row);
    }));
    return [...totals.entries()].map(([productId, v]) => ({ productId, ...v })).sort((a, b) => b.quantity - a.quantity);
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