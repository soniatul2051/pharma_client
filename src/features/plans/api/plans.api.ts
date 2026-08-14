import axios from 'axios';
import { getStoredAccessToken } from '@/shared/lib/apiClient';
import type { Plan } from '../types';

// This CRM's owner Plans/Checkout is served by the separate admin service
// (Plan/Coupon/PaymentOrder data + Razorpay orders all live there — see
// admin/backend), the same service the CRMSWEB reference app talks to. It is
// not medical's own API, so this uses its own axios instance (baseURL +
// auth) rather than shared/lib/apiClient.ts's `apiClient`, which is bound to
// medical's own refresh-token flow.
const ADMIN_BASE_URL = import.meta.env.VITE_ADMIN_BASE_URL || 'http://localhost:8001/api/v1';

export const CRM_TYPE = 'pharmacy';

export const adminClient = axios.create({
  baseURL: ADMIN_BASE_URL,
  timeout: 15000,
});

// The admin backend accepts a Bearer token equally to a cookie — attaching it
// explicitly here avoids relying on cross-origin/cross-port cookie sharing.
adminClient.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token) config.headers['Authorization'] = `Bearer ${token}`;
  return config;
});

interface AdminEnvelope<T> {
  data: T;
  message?: string;
  success?: boolean;
}

const unwrapAdmin = <T>(promise: Promise<{ data: AdminEnvelope<T> }>): Promise<T> =>
  promise.then((res) => res.data.data);

// Shared across PlansPage and Checkout so navigating from the plan grid to
// /plans/:id/checkout reuses the already-cached list instead of refetching.
export const PLANS_QUERY_KEY = ['pharmacy-plans'];

export const fetchPlans = (): Promise<Plan[]> =>
  unwrapAdmin<Plan[]>(adminClient.get('/subscriptions/plans', { params: { crmType: CRM_TYPE } })).then(
    (plans) => plans ?? [],
  );

export interface CouponPreview {
  code: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  originalAmount: number; // paise
  discountAmount: number; // paise
  finalAmount: number; // paise
}

export const validateCoupon = (input: {
  code: string;
  planId: string;
  durationMonths?: number;
}): Promise<CouponPreview> =>
  unwrapAdmin<CouponPreview>(
    adminClient.post('/coupons/validate', { ...input, crmType: CRM_TYPE }),
  );

export interface CreateOrderResponse {
  dbOrderId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
  planId: string;
  planName: string;
  originalAmount: number;
  discountAmount: number;
  couponCode?: string;
  durationDays: number;
  taxableAmount: number;
  gstRate: number;
  gstAmount: number;
  gstNumber?: string;
}

export const createOrder = (input: {
  planId: string;
  couponCode?: string;
  durationMonths?: number;
  gstNumber?: string;
}): Promise<CreateOrderResponse> =>
  unwrapAdmin<CreateOrderResponse>(adminClient.post('/payments/orders', { ...input, crmType: CRM_TYPE }));

export interface VerifyPaymentInput {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export const verifyPayment = (input: VerifyPaymentInput): Promise<unknown> =>
  unwrapAdmin(adminClient.post('/payments/verify', input));
