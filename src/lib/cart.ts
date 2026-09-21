import { useSyncExternalStore } from "react";

export interface CartItem { productId: string; quantity: number }
const KEY = "import_app_cart";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();

function readFromStorage(): CartItem[] {
  if (typeof window === "undefined") return EMPTY;
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

// Cached snapshot — MUST be a stable reference between updates for useSyncExternalStore.
let snapshot: CartItem[] = readFromStorage();

function commit(items: CartItem[]) {
  snapshot = items;
  if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach(l => l());
}

export const cart = {
  get: () => snapshot,
  add(productId: string, quantity = 1) {
    const items = snapshot.map(i => ({ ...i }));
    const existing = items.find(i => i.productId === productId);
    if (existing) existing.quantity += quantity;
    else items.push({ productId, quantity });
    commit(items);
  },
  setQty(productId: string, quantity: number) {
    commit(snapshot.map(i => i.productId === productId ? { ...i, quantity } : i).filter(i => i.quantity > 0));
  },
  remove(productId: string) { commit(snapshot.filter(i => i.productId !== productId)); },
  clear() { commit([]); },
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
};

export function useCart() {
  return useSyncExternalStore(cart.subscribe, cart.get, () => EMPTY);
}
