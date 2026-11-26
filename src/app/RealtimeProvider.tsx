import React, { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { getStoredAccessToken } from '@/shared/lib/apiClient';
import { connectSocket, disconnectSocket } from '@/shared/lib/socket';
import { getFeatureSettings } from '@/features/settings/api/features.api';
import { getMyBusiness } from '@/features/business/api/business.api';

/** Bridges backend real-time events (see realtime/socket.service.ts) into React
 *  Query cache invalidation — every screen already refetches on invalidation,
 *  so this is the only place that needs to know Socket.IO exists at all. */
export const RealtimeProvider: React.FC = () => {
  const currentUser = useSessionStore((s) => s.currentUser);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!currentUser) {
      disconnectSocket();
      return;
    }
    const token = getStoredAccessToken();
    if (!token) return;

    const socket = connectSocket(token);

    const invalidateStock = () => {
      queryClient.invalidateQueries({ queryKey: ['medicines'] });
      queryClient.invalidateQueries({ queryKey: ['medicines-low-stock'] });
      queryClient.invalidateQueries({ queryKey: ['medicines-expiring'] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['stock-transfers'] });
    };
    const invalidateDashboard = () => queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    const invalidateInvoices = () => queryClient.invalidateQueries({ queryKey: ['invoices'] });
    const refreshFeatures = async () => {
      try {
        const [config, business] = await Promise.all([
          getFeatureSettings(),
          getMyBusiness().catch(() => null),
        ]);
        const store = useSessionStore.getState();
        store.setFeatureConfig(config);
        if (business) store.setBusiness(business);
        queryClient.invalidateQueries({ queryKey: ['feature-settings'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      } catch {
        // ignore transient refresh failure
      }
    };

    socket.on('stock:changed', invalidateStock);
    socket.on('dashboard:refresh', invalidateDashboard);
    socket.on('invoice:changed', invalidateInvoices);
    socket.on('features:updated', refreshFeatures);

    return () => {
      socket.off('stock:changed', invalidateStock);
      socket.off('dashboard:refresh', invalidateDashboard);
      socket.off('invoice:changed', invalidateInvoices);
      socket.off('features:updated', refreshFeatures);
    };
  }, [currentUser, queryClient]);

  return null;
};

export default RealtimeProvider;
