import React, { useCallback, useEffect, useState } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { offlineQueueCount } from '@/shared/lib/offlineQueue';
import { trySyncOfflineInvoices } from '@/shared/lib/offlineSync';
import { toast } from '@/shared/stores/toastStore';
import { useIsFeatureEnabled } from '@/features/auth/store/sessionStore';

/** FR-19.6 — surfaces the offline billing queue (see offlineQueue.ts /
 *  Billing.tsx) and drives auto-sync on reconnect so a cashier never has to
 *  know the mechanism exists unless there's actually something queued. */
export const OfflineSyncBadge: React.FC = () => {
  const enabled = useIsFeatureEnabled('offline_billing');
  const [count, setCount] = useState(offlineQueueCount());
  const [syncing, setSyncing] = useState(false);
  const queryClient = useQueryClient();

  const refreshCount = useCallback(() => setCount(offlineQueueCount()), []);

  const runSync = useCallback(async () => {
    if (syncing || offlineQueueCount() === 0) return;
    setSyncing(true);
    try {
      const result = await trySyncOfflineInvoices();
      refreshCount();
      if (result.synced > 0) {
        toast.success(`Synced ${result.synced} offline sale${result.synced === 1 ? '' : 's'}.`);
        queryClient.invalidateQueries({ queryKey: ['invoices'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      }
      if (result.failed > 0) {
        toast.error(`${result.failed} offline sale${result.failed === 1 ? '' : 's'} could not be synced — check the queue.`);
      }
    } finally {
      setSyncing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncing, refreshCount, queryClient]);

  useEffect(() => {
    window.addEventListener('offline-queue-changed', refreshCount);
    window.addEventListener('online', runSync);
    if (navigator.onLine) runSync();
    return () => {
      window.removeEventListener('offline-queue-changed', refreshCount);
      window.removeEventListener('online', runSync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!enabled || count === 0) return null;

  return (
    <button
      onClick={runSync}
      disabled={syncing}
      title={`${count} sale${count === 1 ? '' : 's'} saved offline — click to retry sync`}
      className="flex h-9 items-center gap-1.5 rounded-lg border px-2 sm:px-2.5 text-xs font-bold disabled:opacity-60 shrink-0"
      style={{ borderColor: 'var(--warning-border, #F59E0B)', background: 'var(--warning-bg, #FFFBEB)', color: 'var(--warning, #B45309)' }}
    >
      {syncing ? <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" /> : <WifiOff className="h-3.5 w-3.5 shrink-0" />}
      <span className="lg:hidden">{count}</span>
      <span className="hidden lg:inline">{count} offline</span>
    </button>
  );
};

export default OfflineSyncBadge;
