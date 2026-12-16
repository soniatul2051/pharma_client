import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { AuthenticatedUser, OptionalModule } from '@/shared/types';

export interface LoginResult {
  requiresOtp?: boolean;
  email?: string;
  accessToken?: string;
  refreshToken?: string;
  user?: AuthenticatedUser;
}

// FR-1.2: email remains the primary login identifier; phone is an additional
// alternative. Pass exactly one of the two.
export const login = (identifier: { email?: string; phone?: string }, password: string) =>
  unwrap<LoginResult>(apiClient.post('/auth/login', { ...identifier, password }));

export const verifyOtpLogin = (email: string, otp: string) =>
  unwrap<LoginResult>(apiClient.post('/auth/login/verify-otp', { email, otp }));

export const requestPasswordReset = (email: string) =>
  unwrap<null>(apiClient.post('/auth/password/forgot', { email }));

export const resetPassword = (email: string, otp: string, newPassword: string) =>
  unwrap<null>(apiClient.post('/auth/password/reset', { email, otp, newPassword }));

export const changePassword = (currentPassword: string, newPassword: string) =>
  unwrap<null>(apiClient.post('/auth/password/change', { currentPassword, newPassword }));

export const logoutRequest = async () => {
  try {
    return await unwrap<null>(apiClient.post('/auth/logout'));
  } finally {
    if (typeof window !== 'undefined') {
      if ('caches' in window) {
        caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).catch(() => {});
      }
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHES' });
      }
    }
  }
};

export const getMe = () => unwrap<AuthenticatedUser>(apiClient.get('/auth/me'));

export interface RegisterBusinessPayload {
  businessName: string;
  gstin?: string;
  address?: { stateCode?: string; state?: string; city?: string; addressLine?: string; pinCode?: string };
  phone?: string;
  email?: string;
  enabledModules?: OptionalModule[];
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  ownerPassword: string;
}

export interface RegisterBusinessResult {
  business: { _id: string; businessName: string };
  branch: { _id: string; name: string };
  owner: AuthenticatedUser;
}

export const registerBusiness = (payload: RegisterBusinessPayload) =>
  unwrap<RegisterBusinessResult>(apiClient.post('/businesses', payload));
