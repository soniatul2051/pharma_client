import { useSessionStore } from '@/features/auth/store/sessionStore';
import { Role } from '@/shared/types';

/** Mirrors the reference app's PermissionContext: reads the fine-grained
 *  permission grants embedded on the session (see auth.middleware.ts on the
 *  backend), gates UI the same way requirePermission() gates the API —
 *  Owner/Super Admin bypass entirely, an explicitly suspended record blocks
 *  everything, and no record at all means "not customized yet" (allowed,
 *  since the role-based route/nav gating already covers that case). */
export function usePermission() {
  const currentUser = useSessionStore((s) => s.currentUser);

  const isBypassRole = currentUser?.role === Role.OWNER || currentUser?.role === Role.SUPER_ADMIN;
  const permissions = currentUser?.permissions ?? [];
  const isPermissionActive = isBypassRole || currentUser?.permissionIsActive !== false;

  const hasPermission = (resource: string, action: string): boolean => {
    if (isBypassRole) return true;
    if (!isPermissionActive) return false;
    if (permissions.length === 0) return true;
    const match = permissions.find((p) => p.resource === resource);
    return match?.actions.includes(action) ?? false;
  };

  return { hasPermission, isPermissionActive, permissions };
}
