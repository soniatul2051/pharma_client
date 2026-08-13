import { useCallback, useMemo } from 'react';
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

  /**
   * Memoised deliberately. This used to be a plain function, so every render of
   * every consumer produced a new reference — which is invisible until someone
   * puts it (or a memo derived from it) in a dependency array. Then the deps
   * change on every render, the effect re-runs, its setState triggers another
   * render, and the cycle repeats: a render loop that, in GlobalSearch, re-fired
   * every category's API call indefinitely.
   *
   * The deps are all primitives or a reference straight off the session store,
   * so this stays stable until the user's permissions actually change.
   */
  const hasPermission = useCallback(
    (resource: string, action: string): boolean => {
      if (isBypassRole) return true;
      if (!isPermissionActive) return false;
      if (permissions === undefined) return true;
      const match = permissions.find((p) => p.resource === resource);
      return match?.actions.includes(action) ?? false;
    },
    [isBypassRole, isPermissionActive, permissions],
  );

  // The object itself is memoised too — destructuring hides it, but a fresh
  // object each render is the same footgun for anyone who depends on the whole
  // return value, and `permissions ?? []` would allocate a new array regardless.
  return useMemo(
    () => ({ hasPermission, isPermissionActive, permissions: permissions ?? [] }),
    [hasPermission, isPermissionActive, permissions],
  );
}
