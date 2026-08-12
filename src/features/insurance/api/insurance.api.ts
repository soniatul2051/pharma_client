import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { InsuranceClaim, ClaimStatus, PaginatedResult } from '@/shared/types';

export const listClaims = (params: { status?: ClaimStatus; customerId?: string; page?: number; limit?: number } = {}) =>
  unwrap<PaginatedResult<InsuranceClaim>>(apiClient.get('/insurance-claims', { params }));

export const submitClaim = (invoiceId: string) => unwrap<InsuranceClaim>(apiClient.post('/insurance-claims', { invoiceId }));

export const updateClaimStatus = (id: string, status: ClaimStatus, statusNote?: string) =>
  unwrap<InsuranceClaim>(apiClient.patch(`/insurance-claims/${id}/status`, { status, statusNote }));

export type ClaimExportFormat = 'excel' | 'csv' | 'pdf';

// FR-11.3: claim register export for batch TPA submission / reconciliation.
export const exportClaims = async (params: { status?: ClaimStatus; from?: string; to?: string }, format: ClaimExportFormat) => {
  const res = await apiClient.get('/insurance-claims/export', { params: { ...params, format }, responseType: 'blob' });
  return res.data as Blob;
};
