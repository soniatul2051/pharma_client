import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Rfq, RfqStatus, PaginatedResult, PurchaseOrder } from '@/shared/types';

export const listRfqs = (params: { status?: RfqStatus; branchId?: string; page?: number; limit?: number } = {}) =>
  unwrap<PaginatedResult<Rfq>>(apiClient.get('/rfqs', { params }));

export const getRfq = (id: string) => unwrap<Rfq>(apiClient.get(`/rfqs/${id}`));

export interface CreateRfqInput {
  branchId: string;
  items: { medicineId: string; quantity: number }[];
  supplierIds: string[];
  expectedDate?: string;
  notes?: string;
}

export const createRfq = (payload: CreateRfqInput) => unwrap<Rfq>(apiClient.post('/rfqs', payload));

export const sendRfq = (id: string) => unwrap<Rfq>(apiClient.patch(`/rfqs/${id}/send`, {}));

export interface SubmitRfqResponseInput {
  supplierId: string;
  items: { medicineId: string; rate: number; availableQuantity: number }[];
  notes?: string;
}

export const submitRfqResponse = (id: string, payload: SubmitRfqResponseInput) =>
  unwrap<Rfq>(apiClient.post(`/rfqs/${id}/responses`, payload));

export const closeRfq = (id: string) => unwrap<Rfq>(apiClient.patch(`/rfqs/${id}/close`, {}));

export const convertRfqToPO = (id: string, supplierId: string, expectedDate?: string) =>
  unwrap<{ rfq: Rfq; purchaseOrder: PurchaseOrder }>(apiClient.post(`/rfqs/${id}/convert`, { supplierId, expectedDate }));
