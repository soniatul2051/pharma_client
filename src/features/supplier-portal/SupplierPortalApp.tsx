import React, { useEffect } from 'react';
import { useSupplierPortalStore } from './store/supplierPortalStore';
import { getStoredSupplierToken, clearStoredSupplierToken } from './api/supplierPortalClient';
import * as supplierPortalApi from './api/supplierPortal.api';
import { SupplierPortalLogin } from './pages/SupplierPortalLogin';
import { SupplierPortalDashboard } from './pages/SupplierPortalDashboard';

const LoadingScreen: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-100 font-sans">
    <span className="text-sm font-medium text-slate-500">Loading…</span>
  </div>
);

/**
 * FR-6.7: standalone entry point for the supplier self-service portal —
 * mounted at /supplier-portal in app/App.tsx, completely outside the staff
 * AUTH_ROUTES/PROTECTED_ROUTES + AuthGuard/AppShell tree. It has its own
 * session (a Zustand store scoped to this feature, backed by its own
 * localStorage token — see supplierPortalClient.ts) and its own bootstrap,
 * so it never touches — and can't be gated or broken by — the staff session
 * in features/auth. Reuses the app's single QueryClientProvider from
 * app/App.tsx (already wraps every route, this one included).
 */
export const SupplierPortalApp: React.FC = () => {
  const supplierUser = useSupplierPortalStore((s) => s.supplierUser);
  const setSupplierUser = useSupplierPortalStore((s) => s.setSupplierUser);
  const isBootstrapping = useSupplierPortalStore((s) => s.isBootstrapping);
  const setIsBootstrapping = useSupplierPortalStore((s) => s.setIsBootstrapping);

  useEffect(() => {
    const token = getStoredSupplierToken();
    if (!token) {
      setIsBootstrapping(false);
      return;
    }
    supplierPortalApi
      .getMe()
      .then(setSupplierUser)
      .catch(() => clearStoredSupplierToken())
      .finally(() => setIsBootstrapping(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isBootstrapping) return <LoadingScreen />;

  return supplierUser ? <SupplierPortalDashboard /> : <SupplierPortalLogin />;
};

export default SupplierPortalApp;
