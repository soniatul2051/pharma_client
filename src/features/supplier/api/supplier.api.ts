import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Supplier, SupplierPayment, SupplierType, SupplierStatus, SupplierContactPerson, SupplierMedicineRow, PaginatedResult } from '@/shared/types';

export const listSuppliers = (params: { search?: string; page?: number; limit?: number; status?: SupplierStatus }) =>
  unwrap<PaginatedResult<Supplier>>(apiClient.get('/suppliers', { params }));

export const getSupplier = (id: string) => unwrap<Supplier>(apiClient.get(`/suppliers/${id}`));

// What this supplier has actually supplied, and at what price — the reverse
// pivot of medicine.api.ts's getMedicineSuppliers.
export const getSupplierMedicines = (id: string) =>
  unwrap<SupplierMedicineRow[]>(apiClient.get(`/suppliers/${id}/medicines`));

export const listPayables = () => unwrap<Supplier[]>(apiClient.get('/suppliers/payables'));

export interface CreateSupplierInput {
  name: string;
  brandName?: string;
  supplierType?: SupplierType;
  phone?: string;
  alternateNumber?: string;
  email?: string;
  website?: string;
  gstin?: string;
  panNumber?: string;
  address?: { addressLine?: string; city?: string; state?: string; pinCode?: string };
  contactPersons?: SupplierContactPerson[];
  paymentTermsDays?: number;
  notes?: string;
  tags?: string[];
}

export const createSupplier = (payload: CreateSupplierInput) =>
  unwrap<Supplier>(apiClient.post('/suppliers', payload));

export const updateSupplier = (id: string, payload: Partial<CreateSupplierInput> & { ratingScore?: number; status?: SupplierStatus; isActive?: boolean }) =>
  unwrap<Supplier>(apiClient.patch(`/suppliers/${id}`, payload));

export interface RecordSupplierPaymentInput {
  amount: number;
  method: string;
  reference?: string;
  note?: string;
}

export const recordSupplierPayment = (id: string, payload: RecordSupplierPaymentInput) =>
  unwrap<{ payment: SupplierPayment; supplier: Supplier }>(apiClient.post(`/suppliers/${id}/payments`, payload));

export const listSupplierPayments = (id: string) =>
  unwrap<SupplierPayment[]>(apiClient.get(`/suppliers/${id}/payments`));

export interface SupplierBulkImportRow {
  name?: string;
  brandName?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  panNumber?: string;
  paymentTermsDays?: number;
}

export interface SupplierBulkImportResult {
  created: number;
  failed: number;
  errors: { row: number; message: string }[];
}

export const bulkImportSuppliers = (rows: SupplierBulkImportRow[]) =>
  unwrap<SupplierBulkImportResult>(apiClient.post('/suppliers/bulk-import', { rows }));
