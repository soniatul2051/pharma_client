/** FR-19.6: offline billing queue — the retail billing screen queues a sale
 *  locally when the network is unavailable at checkout, instead of losing it,
 *  and replays it automatically once connectivity returns (see offlineSync.ts).
 *  localStorage is enough here: the queue is small (a handful of bills at
 *  most between reconnects) and needs no transactional guarantees beyond
 *  "don't lose the array on tab close", which localStorage already gives. */
import type { CreateInvoiceInput } from '@/features/invoice/api/invoice.api';

const STORAGE_KEY = 'pharmacore_offline_invoice_queue';

export interface QueuedInvoice {
  localId: string;
  idempotencyKey: string;
  queuedAt: string;
  payload: CreateInvoiceInput;
  /** Set after a sync attempt fails with a real server error (not just "offline") — surfaced to the user instead of retried forever. */
  lastError?: string;
}

export const generateIdempotencyKey = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const readQueue = (): QueuedInvoice[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as QueuedInvoice[]) : [];
  } catch {
    return [];
  }
};

const writeQueue = (queue: QueuedInvoice[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  window.dispatchEvent(new CustomEvent('offline-queue-changed'));
};

export const listOfflineInvoices = (): QueuedInvoice[] => readQueue();

export const enqueueOfflineInvoice = (
  payload: CreateInvoiceInput,
  idempotencyKey = generateIdempotencyKey(),
): QueuedInvoice => {
  const entry: QueuedInvoice = {
    localId: `offline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    idempotencyKey,
    queuedAt: new Date().toISOString(),
    payload,
  };
  writeQueue([...readQueue(), entry]);
  return entry;
};

export const removeOfflineInvoice = (localId: string) => {
  writeQueue(readQueue().filter((q) => q.localId !== localId));
};

export const markOfflineInvoiceError = (localId: string, message: string) => {
  writeQueue(readQueue().map((q) => (q.localId === localId ? { ...q, lastError: message } : q)));
};

export const offlineQueueCount = (): number => readQueue().length;
