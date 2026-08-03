import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { InsuranceClaim, ClaimStatus, PaginatedResult } from '@/shared/types';

export const listClaims = (params: { status?: ClaimStatus; customerId?: string; page?: number; limit?: number } = {}) =>
  unwrap<PaginatedResult<InsuranceClaim>>(apiClient.get('/insurance-claims', { params }));

export const submitClaim = (invoiceId: string) => unwrap<InsuranceClaim>(apiClient.post('/insurance-claims', { invoiceId }));

export const updateClaimStatus = (id: string, status: ClaimStatus, statusNote?: string) =>
  unwrap<InsuranceClaim>(apiClient.patch(`/insurance-claims/${id}/status`, { status, statusNote }));
