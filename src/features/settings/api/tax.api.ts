import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { PaginatedResult, TaxApplicableTo, TaxClass, TaxRate, TaxType } from '@/shared/types';

export interface TaxRateInput {
  name: string;
  code: string;
  description?: string;
  taxClass: TaxClass;
  taxType: TaxType;
  rate: number;
  components?: { name: string; rate: number }[];
  hsnCode?: string;
  sacCode?: string;
  isDefault?: boolean;
  isActive?: boolean;
  appliesTo?: TaxApplicableTo[];
}

export const listTaxRates = (params: { search?: string; taxClass?: TaxClass | 'ALL'; isActive?: boolean; page?: number; limit?: number }) =>
  unwrap<PaginatedResult<TaxRate>>(
    apiClient.get('/tax-rates', {
      params: { ...params, taxClass: params.taxClass === 'ALL' ? undefined : params.taxClass, limit: params.limit ?? 100 },
    }),
  );

export const createTaxRate = (payload: TaxRateInput) => unwrap<TaxRate>(apiClient.post('/tax-rates', payload));

export const updateTaxRate = (id: string, payload: Partial<TaxRateInput>) =>
  unwrap<TaxRate>(apiClient.patch(`/tax-rates/${id}`, payload));

export const deleteTaxRate = (id: string) => unwrap<TaxRate>(apiClient.delete(`/tax-rates/${id}`));

export interface TaxCalculationResult {
  baseAmount: number;
  taxAmount: number;
  totalAmount: number;
  effectiveRate: number;
  breakdown: { name: string; rate: number; amount: number }[];
}

export const calculateTax = (payload: { amount: number; taxRateId: string }) =>
  unwrap<TaxCalculationResult>(apiClient.post('/tax-rates/calculate', payload));
