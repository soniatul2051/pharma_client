import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Supplier, PaginatedResult } from '@/shared/types';

export const listSuppliers = (params: { search?: string; page?: number; limit?: number }) =>
  unwrap<PaginatedResult<Supplier>>(apiClient.get('/suppliers', { params }));

export const getSupplier = (id: string) => unwrap<Supplier>(apiClient.get(`/suppliers/${id}`));

export const listPayables = () => unwrap<Supplier[]>(apiClient.get('/suppliers/payables'));

export interface CreateSupplierInput {
  name: string;
  phone?: string;
  email?: string;
  gstin?: string;
  address?: { addressLine?: string; city?: string; state?: string; pinCode?: string };
  paymentTermsDays?: number;
}

export const createSupplier = (payload: CreateSupplierInput) =>
  unwrap<Supplier>(apiClient.post('/suppliers', payload));

export const updateSupplier = (id: string, payload: Partial<CreateSupplierInput> & { ratingScore?: number; isActive?: boolean }) =>
  unwrap<Supplier>(apiClient.patch(`/suppliers/${id}`, payload));
