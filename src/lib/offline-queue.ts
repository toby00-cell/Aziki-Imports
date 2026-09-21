import { api } from "@/services/api";

const QUEUE_KEY = "import_app_offline_queue";

export type QueuedWithdrawal = {
  id: string;
  warehouseId: string;
  productId: string;
  productName: string;
  quantity: number;
  reason: string;
  userId: string;
  queuedAt: string;
  needsReview?: boolean;
  reviewNote?: string;
};

function read(): QueuedWithdrawal[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedWithdrawal[]) : [];
  } catch {
    return [];
  }
}

function write(queue: QueuedWithdrawal[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  // let any listening UI (e.g. a header badge) know the queue changed
  window.dispatchEvent(new CustomEvent("offline-queue-changed"));
}

export function getQueue(): QueuedWithdrawal[] {
  return read();
}

export function queueCount(): number {
  return read().length;
}

export function enqueueWithdrawal(entry: Omit<QueuedWithdrawal, "id" | "queuedAt">): QueuedWithdrawal {
  const queue = read();
  const item: QueuedWithdrawal = {
    ...entry,
    id: `off_${Math.random().toString(36).slice(2, 10)}`,
    queuedAt: new Date().toISOString(),
  };
  queue.push(item);
  write(queue);
  return item;
}

function removeFromQueue(id: string) {
  write(read().filter(e => e.id !== id));
}

function markNeedsReview(id: string, note: string) {
  write(read().map(e => (e.id === id ? { ...e, needsReview: true, reviewNote: note } : e)));
}

/**
 * Replays every queued withdrawal against the real data layer, in order.
 * Entries that apply successfully are removed from the queue. Entries that
 * fail (e.g. the stock they referred to has since changed) are kept and
 * flagged for review rather than silently dropped.
 * Returns a summary so the caller can show a toast.
 */
export async function syncOfflineQueue(): Promise<{ synced: number; failed: number }> {
  const queue = read().filter(e => !e.needsReview); // don't auto-retry flagged entries
  let synced = 0;
  let failed = 0;
  for (const entry of queue) {
    try {
      await api.recordWithdrawal(entry.warehouseId, entry.productId, entry.quantity, entry.reason, entry.userId);
      removeFromQueue(entry.id);
      synced += 1;
    } catch (e) {
      markNeedsReview(entry.id, (e as Error).message || "Failed to sync");
      failed += 1;
    }
  }
  return { synced, failed };
}

export function discardReviewedEntry(id: string) {
  removeFromQueue(id);
}
