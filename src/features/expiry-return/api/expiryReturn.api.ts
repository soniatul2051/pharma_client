import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { PaginatedResult } from '@/shared/types';

export interface NearExpiryBucket {
  count: number;
  value: number;
}

export interface NearExpiryRow {
  batchId: string;
  batchNo: string;
  medicineId: string;
  medicineName: string;
  branchId: string;
  branchName: string;
  supplierId: string | null;
  supplierName: string;
  expiryDate: string;
  daysToExpiry: number;
  quantity: number;
  purchasePrice: number;
  stockValue: number;
  eligibleForReturn: boolean;
  eligibilityReason?: string;
}

export interface NearExpiryDashboard {
  buckets: {
    expired: NearExpiryBucket;
    days30: NearExpiryBucket;
    days60: NearExpiryBucket;
    days90: NearExpiryBucket;
    days180: NearExpiryBucket;
  };
  rows: NearExpiryRow[];
}

export interface ExpiryReturnRecord {
  _id: string;
  returnNumber: string;
  branchId: { _id: string; name: string } | string;
  supplierId: { _id: string; name: string; phone?: string } | string;
  status: string;
  totalValue: number;
  creditNoteNo?: string;
  creditNoteAmount?: number;
  settledAmount: number;
  rejectionReason?: string;
  items: Array<{
    medicineName: string;
    batchNo: string;
    expiryDate: string;
    quantity: number;
    purchasePrice: number;
    lineValue: number;
  }>;
  createdAt: string;
}

export interface ExpiryDisposalRecord {
  _id: string;
  medicineName: string;
  batchNo: string;
  quantity: number;
  lossAmount: number;
  disposalMethod: string;
  witnessName?: string;
  certificateNo?: string;
  disposedAt: string;
}

export const getNearExpiryDashboard = (params: {
  branchId?: string;
  supplierId?: string;
  days?: number;
} = {}) => unwrap<NearExpiryDashboard>(apiClient.get('/expiry-returns/near-expiry', { params }));

export const exportNearExpiryReport = async (
  params: { branchId?: string; days?: number },
  format: 'excel' | 'csv' | 'pdf',
) => {
  const res = await apiClient.get('/expiry-returns/near-expiry/export', {
    params: { ...params, format },
    responseType: 'blob',
  });
  return res.data as Blob;
};

export const listExpiryReturns = (params: {
  branchId?: string;
  status?: string;
  page?: number;
} = {}) => unwrap<PaginatedResult<ExpiryReturnRecord>>(apiClient.get('/expiry-returns', { params }));

export const createExpiryReturn = (payload: {
  branchId: string;
  supplierId: string;
  items: Array<{ batchId: string; quantity: number }>;
  submitImmediately?: boolean;
  notes?: string;
}) => unwrap<ExpiryReturnRecord>(apiClient.post('/expiry-returns', payload));

export const transitionExpiryReturn = (
  id: string,
  action: 'submit' | 'approve' | 'reject' | 'cancel' | 'dispatch' | 'supplier-received',
  reason?: string,
) => unwrap<ExpiryReturnRecord>(apiClient.patch(`/expiry-returns/${id}/${action}`, reason ? { reason } : {}));

export const recordCreditNote = (
  id: string,
  payload: { creditNoteNo: string; creditNoteAmount: number },
) => unwrap<ExpiryReturnRecord>(apiClient.patch(`/expiry-returns/${id}/credit-note`, payload));

export const settleExpiryReturn = (id: string, amount: number) =>
  unwrap<ExpiryReturnRecord>(apiClient.patch(`/expiry-returns/${id}/settle`, { amount }));

export const listDisposals = (branchId?: string) =>
  unwrap<ExpiryDisposalRecord[]>(apiClient.get('/expiry-returns/disposals', { params: branchId ? { branchId } : {} }));

export const createDisposal = (payload: {
  batchId: string;
  quantity: number;
  disposalMethod: 'incineration' | 'manufacturer_pickup' | 'authorized_agency' | 'other';
  witnessName?: string;
  certificateNo?: string;
  notes?: string;
}) => unwrap<ExpiryDisposalRecord>(apiClient.post('/expiry-returns/disposals', payload));
