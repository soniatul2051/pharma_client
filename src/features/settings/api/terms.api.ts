import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { PaginatedResult, Terms, TermsType } from '@/shared/types';

export const listTerms = (params: { type?: TermsType | 'ALL'; search?: string; page?: number; limit?: number }) =>
  unwrap<PaginatedResult<Terms>>(
    apiClient.get('/terms', { params: { ...params, type: params.type === 'ALL' ? undefined : params.type, limit: params.limit ?? 50 } }),
  );

export interface TermsInput {
  title: string;
  type: TermsType;
  content: string;
  isDefault?: boolean;
}

export const createTerms = (payload: TermsInput) => unwrap<Terms>(apiClient.post('/terms', payload));

export const updateTerms = (id: string, payload: Partial<TermsInput> & { isActive?: boolean }) =>
  unwrap<Terms>(apiClient.patch(`/terms/${id}`, payload));

export const deleteTerms = (id: string) => unwrap<null>(apiClient.delete(`/terms/${id}`));

export const setDefaultTerms = (id: string) => unwrap<Terms>(apiClient.patch(`/terms/${id}/default`));

export const toggleActiveTerms = (id: string) => unwrap<Terms>(apiClient.patch(`/terms/${id}/toggle-active`));
