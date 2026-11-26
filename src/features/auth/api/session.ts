import { useSessionStore } from '../store/sessionStore';
import { clearStoredAccessToken, getStoredAccessToken, setStoredAccessToken } from '@/shared/lib/apiClient';
import type { AuthenticatedUser } from '@/shared/types';
import { getMe, type LoginResult } from './auth.api';
import { getMyBusiness } from '@/features/business/api/business.api';
import { getFeatureSettings } from '@/features/settings/api/features.api';

/** Persists tokens from a successful login/OTP-verify response. */
export const persistLoginResult = (result: LoginResult) => {
  if (result.accessToken) setStoredAccessToken(result.accessToken);
};

/** Applies a resolved user into the session store, fetching their business
 *  alongside so the nav can gate optional modules immediately. */
export const applySession = async (user: AuthenticatedUser) => {
  const store = useSessionStore.getState();
  store.setCurrentUser(user);
  store.setActiveBranchId(user.activeBranchId ?? user.branchIds[0] ?? null);
  try {
    const [business, featureConfig] = await Promise.all([
      getMyBusiness(),
      getFeatureSettings().catch(() => null),
    ]);
    store.setBusiness(business);
    if (featureConfig) store.setFeatureConfig(featureConfig);
  } catch {
    store.setBusiness(null);
    store.setFeatureConfig(null);
  }
};

export const clearSession = () => {
  clearStoredAccessToken();
  useSessionStore.getState().reset();
};

/** Restores a session from a persisted access token on hard refresh/app load. */
export const bootstrapSession = async () => {
  const store = useSessionStore.getState();
  const token = getStoredAccessToken();

  if (!token) {
    store.setIsBootstrapping(false);
    return;
  }

  try {
    const user = await getMe();
    await applySession(user);
  } catch {
    clearStoredAccessToken();
  } finally {
    store.setIsBootstrapping(false);
  }
};
