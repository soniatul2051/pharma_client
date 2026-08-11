/**
 * FR-6.7: a dedicated axios instance for the supplier self-service portal —
 * deliberately NOT the shared `apiClient` (shared/lib/apiClient.ts). That
 * client attaches the staff session's Bearer token from a fixed localStorage
 * key and auto-refreshes via the staff /auth/refresh cookie flow; reusing it
 * here would mean a supplier's token and a staff member's token fight over
 * the same storage slot if both are ever open in the same browser (e.g. an
 * Admin testing the portal while still logged into the main app). This
 * instance has its own storage key and no cookie/refresh coupling at all —
 * the supplier-portal JWT is long-lived enough (same ACCESS_TOKEN_EXPIRY as
 * staff tokens) that a silent-refresh dance isn't worth the complexity for
 * this narrow, read-mostly surface; a 401 just bounces back to the portal login.
 */
import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8030/api/v1';
const TOKEN_KEY = 'pharmacore_supplierPortal_accessToken';

export const supplierPortalClient = axios.create({
  baseURL: `${BASE_URL}/supplier-portal`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

export const getStoredSupplierToken = () => localStorage.getItem(TOKEN_KEY);
export const setStoredSupplierToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearStoredSupplierToken = () => localStorage.removeItem(TOKEN_KEY);

supplierPortalClient.interceptors.request.use((config) => {
  const token = getStoredSupplierToken();
  if (token) config.headers['Authorization'] = `Bearer ${token}`;
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

export interface SupplierPortalEnvelope<T> {
  statusCode: number;
  data: T;
  message: string;
  success: boolean;
}

export const unwrapSupplierPortal = <T>(promise: Promise<{ data: SupplierPortalEnvelope<T> }>): Promise<T> =>
  promise.then((res) => res.data.data);

export const supplierPortalErrorMessage = (err: unknown, fallback = 'Something went wrong.'): string => {
  const anyErr = err as { response?: { data?: { message?: string } }; message?: string };
  return anyErr?.response?.data?.message || anyErr?.message || fallback;
};
