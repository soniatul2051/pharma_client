import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, Settings, ArrowLeft } from 'lucide-react';
import { FEATURE_MAP, type FeatureKey } from '@/shared/features/featureRegistry';
import { useIsFeatureEnabled, useSessionStore } from '@/features/auth/store/sessionStore';
import { Role } from '@/shared/types';

interface Props {
  featureKey?: FeatureKey;
  children: React.ReactNode;
}

/**
 * Prevents rendering a disabled feature page when navigated to directly via URL.
 * Disabled feature components never mount, so they never fire background queries.
 */
export const FeatureGuard: React.FC<Props> = ({ featureKey, children }) => {
  const enabled = useIsFeatureEnabled(featureKey);
  const currentUser = useSessionStore((s) => s.currentUser);
  const isAdmin =
    currentUser?.role === Role.OWNER ||
    currentUser?.role === Role.SUPER_ADMIN ||
    currentUser?.role === Role.ADMIN;

  if (!featureKey || enabled) {
    return <>{children}</>;
  }

  const def = FEATURE_MAP.get(featureKey);

  return (
    <div className="flex items-center justify-center min-h-[60vh] p-4">
      <div
        className="w-full max-w-md rounded-2xl border p-6 text-center shadow-sm space-y-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{ background: 'var(--indigo-tint)', color: 'var(--indigo-600)' }}
        >
          <Lock className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold" style={{ color: 'var(--body)' }}>
            {def?.name ?? 'Feature'} is Disabled
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--muted-text)' }}>
            This module is currently turned off for your business workspace.
            {isAdmin
              ? ' You can re-enable it anytime in Feature Management.'
              : ' Contact your business administrator to request access.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-[var(--subtle)]"
            style={{ borderColor: 'var(--border-soft)', color: 'var(--body)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          {isAdmin && (
            <Link
              to="/settings/features"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: 'var(--indigo-600)' }}
            >
              <Settings className="h-3.5 w-3.5" />
              Feature Management
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default FeatureGuard;
