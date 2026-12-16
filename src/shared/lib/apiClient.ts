import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

const LOCAL_API_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8030/api/v1';
const PROD_API_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://pharma-backend-xx3f.onrender.com/api/v1';

export const API_BASE_URL = import.meta.env.PROD ? PROD_API_URL : LOCAL_API_URL;
const LEGACY_ACCESS_TOKEN_KEY = 'pharmacore_accessToken';
let inMemoryAccessToken: string | null = null;

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retryCount?: number;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
  withCredentials: true,
});

export const getStoredAccessToken = () => inMemoryAccessToken;
export const setStoredAccessToken = (token: string) => {
  inMemoryAccessToken = token;
};
export const clearStoredAccessToken = () => {
  inMemoryAccessToken = null;
  try {
    localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
  } catch {
    // ignore storage errors in restricted contexts
  }
};

apiClient.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  // The instance sets a hard 'Content-Type: application/json' default above,
  // which axios does NOT auto-override for FormData bodies (file uploads)
  // since an explicit Content-Type always wins over its own multipart
  // auto-detection. Left as-is, every upload (logo/signature/profile-photo/
  // prescription) gets serialized as JSON instead of multipart, and the
  // multipart boundary bytes end up as an unparseable request body — delete
  // the header here so the browser sets 'multipart/form-data; boundary=...' itself.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

const MAX_RETRIES = 1;
const REFRESH_PATH = '/auth/refresh';

// PharmaCore's refresh endpoint is POST (reads the refreshToken cookie) and
// returns { data: { accessToken } } inside the standard ApiResponse envelope.
apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const axiosError = error as { config?: RetryableRequestConfig; response?: { status?: number } };
    const originalRequest = axiosError.config;

    if (
      !originalRequest ||
      originalRequest.url?.includes(REFRESH_PATH) ||
      originalRequest.url?.includes('/auth/login')
    ) {
      return Promise.reject(error);
    }

    originalRequest._retryCount = originalRequest._retryCount ?? 0;

    if (axiosError.response?.status === 401 && originalRequest._retryCount < MAX_RETRIES) {
      originalRequest._retryCount += 1;
      try {
        const { data } = await apiClient.post<{ data?: { accessToken?: string } }>(REFRESH_PATH);
        const newToken = data?.data?.accessToken;
        if (newToken) {
          setStoredAccessToken(newToken);
          (originalRequest.headers as Record<string, string>)['Authorization'] = `Bearer ${newToken}`;
          return apiClient(originalRequest as AxiosRequestConfig);
        }
      } catch {
        clearStoredAccessToken();
      }
    }

    return Promise.reject(error);
  }
);

export interface ApiEnvelope<T> {
  statusCode: number;
  data: T;
  message: string;
  success: boolean;
}

/** Unwraps PharmaCore's { statusCode, data, message, success } envelope down to just `data`. */
export const unwrap = <T>(promise: Promise<{ data: ApiEnvelope<T> }>): Promise<T> =>
  promise.then((res) => res.data.data);

export interface PaginatedResult<T> {
  docs: T[];
  total: number;
  currentPage: number;
  pageLimit: number;
  totalPages: number;
}

/** Human-readable message out of an axios/ApiError-shaped error, for toasts/inline errors. */
export const apiErrorMessage = (err: unknown, fallback = 'Something went wrong.'): string => {
  const anyErr = err as { response?: { data?: { message?: string } }; message?: string };
  return anyErr?.response?.data?.message || anyErr?.message || fallback;
};
