import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { OnlineOrder, OnlineOrderStatus, SfaVisit, VisitType, PaymentMode } from '@/shared/types';

// Backend returns a plain array (no pagination) for this list endpoint.
export const listOrders = (params: { status?: OnlineOrderStatus; customerId?: string } = {}) =>
  unwrap<OnlineOrder[]>(apiClient.get('/online-store/orders', { params }));

export const getOrder = (id: string) => unwrap<OnlineOrder>(apiClient.get(`/online-store/orders/${id}`));

export interface CreateOnlineOrderInput {
  branchId: string;
  customerId: string;
  items: { medicineId: string; quantity: number }[];
  deliveryAddress?: string;
}

export const createOrder = (payload: CreateOnlineOrderInput) => unwrap<OnlineOrder>(apiClient.post('/online-store/orders', payload));

export const reorderFromInvoice = (invoiceId: string) => unwrap<OnlineOrder>(apiClient.post(`/online-store/orders/reorder/${invoiceId}`, {}));

export const updateOrderStatus = (id: string, status: OnlineOrderStatus) =>
  unwrap<OnlineOrder>(apiClient.patch(`/online-store/orders/${id}/status`, { status }));

export const assignDeliveryPartner = (id: string, deliveryPartnerId: string) =>
  unwrap<OnlineOrder>(apiClient.patch(`/online-store/orders/${id}/delivery-partner`, { deliveryPartnerId }));

export const fulfillOrder = (id: string, paymentSplits: { mode: PaymentMode; amount: number }[]) =>
  unwrap<OnlineOrder>(apiClient.post(`/online-store/orders/${id}/fulfill`, { paymentSplits }));

export const listSfaVisits = () => unwrap<SfaVisit[]>(apiClient.get('/online-store/sfa/visits'));

export interface LogSfaVisitInput {
  visitType: VisitType;
  contactName: string;
  doctorId?: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
}

export const logSfaVisit = (payload: LogSfaVisitInput) => unwrap<SfaVisit>(apiClient.post('/online-store/sfa/visits', payload));
