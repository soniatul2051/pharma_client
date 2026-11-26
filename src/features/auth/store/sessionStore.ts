import { create } from 'zustand';
import type { AuthenticatedUser, Business } from '@/shared/types';
import { FEATURE_MAP, type FeatureKey } from '@/shared/features/featureRegistry';
import type { FeatureSettingsResponse } from '@/features/settings/api/features.api';

interface SessionState {
  currentUser: AuthenticatedUser | null;
  setCurrentUser: (user: AuthenticatedUser | null) => void;

  business: Business | null;
  setBusiness: (business: Business | null) => void;

  featureConfig: FeatureSettingsResponse | null;
  setFeatureConfig: (config: FeatureSettingsResponse | null) => void;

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

  featureConfig: null,
  setFeatureConfig: (featureConfig) => set({ featureConfig }),

  activeBranchId: null,
  setActiveBranchId: (id) => set({ activeBranchId: id }),

  isBootstrapping: true,
  setIsBootstrapping: (loading) => set({ isBootstrapping: loading }),

  reset: () => set({ currentUser: null, business: null, featureConfig: null, activeBranchId: null }),
}));

/** Is the given optional module turned on for the current business? Core
 *  modules aren't gated at all, so callers only check this for optional ones. */
export const isModuleEnabled = (moduleKey: string): boolean =>
  useSessionStore.getState().business?.enabledModules?.includes(moduleKey as never) ?? true;

export const checkFeatureEnabled = (
  key: FeatureKey | undefined,
  featureConfig: FeatureSettingsResponse | null,
  business: Business | null,
): boolean => {
  if (!key) return true;
  const def = FEATURE_MAP.get(key);
  if (def?.mandatory) return true;
  if (featureConfig) {
    if (featureConfig.disabledFeatures?.includes(key)) return false;
    if (featureConfig.enabledFeatures.includes(key)) return true;
    return def?.defaultEnabled ?? true;
  }
  if (def?.legacyOptionalModule && business?.enabledModules) {
    return business.enabledModules.includes(def.legacyOptionalModule);
  }
  return def?.defaultEnabled ?? true;
};

export const isFeatureEnabled = (key?: FeatureKey): boolean => {
  const { featureConfig, business } = useSessionStore.getState();
  return checkFeatureEnabled(key, featureConfig, business);
};

export const useIsFeatureEnabled = (key?: FeatureKey): boolean => {
  const featureConfig = useSessionStore((s) => s.featureConfig);
  const business = useSessionStore((s) => s.business);
  return checkFeatureEnabled(key, featureConfig, business);
};
