import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Scheme, SchemeSlab, SchemeType } from '@/shared/types';

export const listSchemes = (params: { medicineId?: string; activeOnly?: boolean } = {}) =>
  unwrap<Scheme[]>(apiClient.get('/schemes', { params }));

export interface CreateSchemeInput {
  name: string;
  type: SchemeType;
  medicineId?: string;
  category?: string;
  buyQty?: number;
  freeQty?: number;
  slabs?: SchemeSlab[];
  startDate?: string;
  endDate?: string;
}

export const createScheme = (payload: CreateSchemeInput) => unwrap<Scheme>(apiClient.post('/schemes', payload));

export const updateScheme = (id: string, payload: Partial<CreateSchemeInput> & { isActive?: boolean }) =>
  unwrap<Scheme>(apiClient.patch(`/schemes/${id}`, payload));

export const deactivateScheme = (id: string) => unwrap<Scheme>(apiClient.delete(`/schemes/${id}`));

export interface SchemePreview {
  schemeId: string;
  schemeName: string;
  discountPct: number;
}

export const previewScheme = (medicineId: string, quantity: number, category?: string) =>
  unwrap<SchemePreview | null>(apiClient.get('/schemes/preview', { params: { medicineId, quantity, category } }));
