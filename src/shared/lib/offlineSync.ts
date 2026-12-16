import * as invoiceApi from '@/features/invoice/api/invoice.api';
import { listOfflineInvoices, removeOfflineInvoice, markOfflineInvoiceError, type QueuedInvoice } from './offlineQueue';

export interface SyncResult {
  synced: number;
  failed: number;
  stillOffline: boolean;
}

/** Replays every queued offline sale in order. Stops at the first sign the
 *  network itself is still down (no point burning through the rest of the
 *  queue one-by-one against a dead connection) but keeps going past a sale
 *  the server genuinely rejects, since that's a data problem, not a network one. */
export const trySyncOfflineInvoices = async (): Promise<SyncResult> => {
  const queue = listOfflineInvoices();
  let synced = 0;
  let failed = 0;

  for (const entry of queue) {
    try {
      await invoiceApi.createInvoice(entry.payload, entry.idempotencyKey);
      removeOfflineInvoice(entry.localId);
      synced++;
    } catch (err) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      if (!axiosErr.response) {
        // Still offline (or the server is unreachable) — leave the rest of the queue for next time.
        return { synced, failed, stillOffline: true };
      }
      markOfflineInvoiceError(entry.localId, axiosErr.response.data?.message ?? 'Could not sync this sale.');
      failed++;
    }
  }

  return { synced, failed, stillOffline: false };
};

export type { QueuedInvoice };
