import React from 'react';
import { Link } from 'react-router-dom';
import { NAVIGATION_LINKS } from '@/app/navigation';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Role } from '@/shared/types';

const NAV_ROLES_BY_PATH = new Map<string, Role[]>(
  NAVIGATION_LINKS.map((item) => [item.path, item.roles]),
);

export const RoleGuard: React.FC<{
  path: string;
  roles?: Role[];
  children: React.ReactNode;
}> = ({ path, roles, children }) => {
  const currentUser = useSessionStore((s) => s.currentUser);
  const allowedRoles = roles ?? NAV_ROLES_BY_PATH.get(path);

  if (currentUser && allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">Access Restricted</h2>
          <p className="text-xs text-slate-600">
            Your role ({currentUser.role}) does not have permission to view this page.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-block px-3 py-1.5 rounded-lg bg-indigo-600 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
