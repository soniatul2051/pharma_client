import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './queryClient';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { AppShell } from '@/shared/layout/AppShell';
import { ToastContainer } from '@/shared/ui';
import { AUTH_ROUTES, PROTECTED_ROUTES } from '@/app/routes';
import { bootstrapSession } from '@/features/auth/api/session';
import { IdleSessionMonitor } from '@/features/auth/components/IdleSessionMonitor';
import { RealtimeProvider } from './RealtimeProvider';
import { SupplierPortalApp } from '@/features/supplier-portal/SupplierPortalApp';

// Restores a session from a persisted access token before the router
// renders, so a page refresh doesn't bounce a logged-in user to /login.
const SessionBootstrap: React.FC = () => {
  useEffect(() => {
    bootstrapSession();
  }, []);
  return null;
};

const SessionLoadingScreen: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6 font-sans text-slate-800">
    <div className="flex flex-col items-center gap-3">
      <span className="h-12 w-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-extrabold text-xl animate-pulse">
        P
      </span>
      <span className="text-sm font-medium text-slate-500">Restoring your session…</span>
    </div>
  </div>
);

const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isBootstrapping = useSessionStore((s) => s.isBootstrapping);
  const currentUser = useSessionStore((s) => s.currentUser);

  if (isBootstrapping) return <SessionLoadingScreen />;
  if (!currentUser) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

// Wraps the auth routes (/login, /register, ...) so they don't render the
// login form for a flash before a still-restoring, valid session applies.
const AuthRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isBootstrapping = useSessionStore((s) => s.isBootstrapping);
  if (isBootstrapping) return <SessionLoadingScreen />;
  return <>{children}</>;
};

const LayoutWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AuthGuard>
    <IdleSessionMonitor />
    <AppShell>{children}</AppShell>
  </AuthGuard>
);

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionBootstrap />
      <RealtimeProvider />
      <ToastContainer />
      <BrowserRouter>
        <Routes>
          {AUTH_ROUTES.map((route) => (
            <Route key={route.path} path={route.path} element={<AuthRouteGuard>{route.element}</AuthRouteGuard>} />
          ))}

          {PROTECTED_ROUTES.map((route) => (
            <Route key={route.path} path={route.path} element={<LayoutWrapper>{route.element}</LayoutWrapper>} />
          ))}

          {/* FR-6.7: supplier self-service portal — its own auth surface,
              deliberately outside AuthGuard/AppShell (see SupplierPortalApp.tsx). */}
          <Route path="/supplier-portal/*" element={<SupplierPortalApp />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
