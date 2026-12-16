import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './queryClient';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { AppShell } from '@/shared/layout/AppShell';
// Imported from its own module, not the '@/shared/ui' barrel: the barrel
// re-exports RowActionsMenu, so pulling one component from it dragged
// framer-motion into the entry chunk for every first paint.
import { ToastContainer } from '@/shared/ui/ToastContainer';
import { AUTH_ROUTES, PROTECTED_ROUTES } from '@/app/routes';
import { bootstrapSession } from '@/features/auth/api/session';
import { IdleSessionMonitor } from '@/features/auth/components/IdleSessionMonitor';
import { FeatureGuard } from '@/shared/components/FeatureGuard';
import { RoleGuard } from '@/shared/components/RoleGuard';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { RealtimeProvider } from './RealtimeProvider';

// A separate auth surface and layout tree of its own — never needed by a staff
// session, so it stays out of the main bundle entirely.
const SupplierPortalApp = lazy(() =>
  import('@/features/supplier-portal/SupplierPortalApp').then((m) => ({ default: m.SupplierPortalApp })),
);
const PublicInvoiceViewer = lazy(() =>
  import('@/features/invoice/pages/PublicInvoiceViewer').then((m) => ({ default: m.PublicInvoiceViewer })),
);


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

/**
 * Shown while a route's chunk is in flight. Deliberately minimal and inside
 * AppShell, so the sidebar and header stay put and only the content area
 * swaps — a full-screen spinner between pages would read as a page reload and
 * feel worse than the single bundle this replaced.
 */
const RouteFallback: React.FC = () => (
  <div className="flex items-center justify-center py-24" role="status" aria-label="Loading page">
    <span className="h-6 w-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
  </div>
);

const LayoutWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AuthGuard>
    <IdleSessionMonitor />
    <AppShell>
      <ErrorBoundary>
        <Suspense fallback={<RouteFallback />}>{children}</Suspense>
      </ErrorBoundary>
    </AppShell>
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
            <Route
              key={route.path}
              path={route.path}
              element={
                <AuthRouteGuard>
                  <Suspense fallback={<SessionLoadingScreen />}>{route.element}</Suspense>
                </AuthRouteGuard>
              }
            />
          ))}

          {PROTECTED_ROUTES.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                <LayoutWrapper>
                  <RoleGuard path={route.path}>
                    <FeatureGuard featureKey={route.featureKey}>{route.element}</FeatureGuard>
                  </RoleGuard>
                </LayoutWrapper>
              }
            />
          ))}

          {/* FR-6.7: supplier self-service portal — its own auth surface,
              deliberately outside AuthGuard/AppShell (see SupplierPortalApp.tsx). */}
          <Route
            path="/supplier-portal/*"
            element={
              <Suspense fallback={<SessionLoadingScreen />}>
                <SupplierPortalApp />
              </Suspense>
            }
          />

          <Route
            path="/invoice/s/:token"
            element={
              <Suspense fallback={<SessionLoadingScreen />}>
                <PublicInvoiceViewer />
              </Suspense>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
