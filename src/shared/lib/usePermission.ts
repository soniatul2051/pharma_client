import { useSessionStore } from '@/features/auth/store/sessionStore';
import { Role } from '@/shared/types';

/** Mirrors the reference app's PermissionContext: reads the fine-grained
 *  permission grants embedded on the session (see auth.middleware.ts on the
 *  backend), gates UI the same way requirePermission() gates the API —
 *  Owner/Super Admin bypass entirely, an explicitly suspended record blocks
 *  everything, and no record at all means "not customized yet" (allowed,
 *  since the role-based route/nav gating already covers that case).
 *
 *  currentUser.permissions being `undefined` (no Permission doc exists) is
 *  NOT the same as `[]` (a doc exists but every grant was explicitly
 *  cleared) — collapsing those with `?? []` here would make a fully-cleared
 *  matrix silently show every button as allowed on the frontend while the
 *  backend correctly 403s it, which is exactly the bug this hook used to have. */
export function usePermission() {
  const currentUser = useSessionStore((s) => s.currentUser);

  const isBypassRole = currentUser?.role === Role.OWNER || currentUser?.role === Role.SUPER_ADMIN;
  const permissions = currentUser?.permissions;
  const isPermissionActive = isBypassRole || currentUser?.permissionIsActive !== false;

  const hasPermission = (resource: string, action: string): boolean => {
    if (isBypassRole) return true;
    if (!isPermissionActive) return false;
    if (permissions === undefined) return true;
    const match = permissions.find((p) => p.resource === resource);
    return match?.actions.includes(action) ?? false;
  };

  return { hasPermission, isPermissionActive, permissions: permissions ?? [] };
}
