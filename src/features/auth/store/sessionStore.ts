import { create } from 'zustand';
import type { AuthenticatedUser, Business } from '@/shared/types';

interface SessionState {
  currentUser: AuthenticatedUser | null;
  setCurrentUser: (user: AuthenticatedUser | null) => void;

  business: Business | null;
  setBusiness: (business: Business | null) => void;

  activeBranchId: string | null;
  setActiveBranchId: (id: string | null) => void;

  /**
   * True until the initial session-restore attempt (checking a stored access
   * token + fetching /auth/me and /businesses/me) has resolved one way or
   * the other. AuthGuard must wait for this before deciding whether to
   * redirect to /login — checking currentUser before bootstrap resolves
   * always sees null and bounces an already-logged-in user for a flash.
   */
  isBootstrapping: boolean;
  setIsBootstrapping: (loading: boolean) => void;

  reset: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  currentUser: null,
  setCurrentUser: (user) => set({ currentUser: user }),

  business: null,
  setBusiness: (business) => set({ business }),

  activeBranchId: null,
  setActiveBranchId: (id) => set({ activeBranchId: id }),

  isBootstrapping: true,
  setIsBootstrapping: (loading) => set({ isBootstrapping: loading }),

  reset: () => set({ currentUser: null, business: null, activeBranchId: null }),
}));

/** Is the given optional module turned on for the current business? Core
 *  modules aren't gated at all, so callers only check this for optional ones. */
export const isModuleEnabled = (moduleKey: string): boolean =>
  useSessionStore.getState().business?.enabledModules?.includes(moduleKey as never) ?? true;
