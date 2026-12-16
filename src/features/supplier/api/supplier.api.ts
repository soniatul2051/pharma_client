import { apiClient, unwrap } from '@/shared/lib/apiClient';
import { makeQueuedIoApi } from '@/shared/lib/queuedIo';
import type { Supplier, SupplierPayment, SupplierType, SupplierStatus, SupplierContactPerson, SupplierMedicineRow, PaginatedResult } from '@/shared/types';

export const listSuppliers = (params: { search?: string; page?: number; limit?: number; status?: SupplierStatus }) =>
  unwrap<PaginatedResult<Supplier>>(apiClient.get('/suppliers', { params }));

export const getSupplier = (id: string) => unwrap<Supplier>(apiClient.get(`/suppliers/${id}`));

// What this supplier has actually supplied, and at what price — the reverse
// pivot of medicine.api.ts's getMedicineSuppliers.
export const getSupplierMedicines = (id: string) =>
  unwrap<SupplierMedicineRow[]>(apiClient.get(`/suppliers/${id}/medicines`));

export const listPayables = () => unwrap<Supplier[]>(apiClient.get('/suppliers/payables'));

// FR-6.6: vendor performance — on-time delivery %, price consistency, return rate.
export interface VendorPerformanceRow {
  supplierId: string;
  name: string;
  supplierCode?: string;
  ratingScore: number;
  totalPOs: number;
  onTimeDeliveryPct: number | null;
  deliveriesTracked: number;
  priceConsistencyScore: number | null;
  medicinesTracked: number;
  returnRatePct: number;
  purchaseReturnCount: number;
}

export const getVendorPerformance = () => unwrap<VendorPerformanceRow[]>(apiClient.get('/suppliers/performance'));

// FR-6.7: staff-side management of a supplier's self-service portal login.
export interface SupplierPortalUserInfo {
  _id: string;
  name: string;
  email: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export const getPortalUser = (supplierId: string) =>
  unwrap<SupplierPortalUserInfo | null>(apiClient.get(`/suppliers/${supplierId}/portal-user`));

export const createPortalUser = (supplierId: string, payload: { name: string; email: string; password: string }) =>
  unwrap<SupplierPortalUserInfo>(apiClient.post(`/suppliers/${supplierId}/portal-user`, payload));

export const updatePortalUser = (supplierId: string, payload: { name?: string; email?: string; password?: string; isActive?: boolean }) =>
  unwrap<SupplierPortalUserInfo>(apiClient.patch(`/suppliers/${supplierId}/portal-user`, payload));

export interface SupplierInvoiceRow {
  _id: string;
  purchaseOrderId: string | { _id: string; poNumber?: string };
  invoiceNumber: string;
  amount: number;
  fileUrl?: string;
  notes?: string;
  status: 'submitted' | 'acknowledged' | 'disputed';
  statusNote?: string;
  createdAt: string;
}

export const listSupplierInvoices = (supplierId: string) =>
  unwrap<SupplierInvoiceRow[]>(apiClient.get(`/suppliers/${supplierId}/invoices`));

export const reviewSupplierInvoice = (supplierId: string, invoiceId: string, status: 'acknowledged' | 'disputed', statusNote?: string) =>
  unwrap<SupplierInvoiceRow>(apiClient.patch(`/suppliers/${supplierId}/invoices/${invoiceId}`, { status, statusNote }));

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

export const recordSupplierPayment = (id: string, payload: RecordSupplierPaymentInput, idempotencyKey?: string) =>
  unwrap<{ payment: SupplierPayment; supplier: Supplier }>(
    apiClient.post(`/suppliers/${id}/payments`, payload, {
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    }),
  );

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

/**
 * Queued bulk import + export (BULK_DATA_UPLOAD / DATA_EXPORT). Supersedes
 * bulkImportSuppliers above, which creates rows one at a time inside the
 * request and only scales to a few hundred.
 *
 * Export filters: search, city, supplierType, status, isActive.
 */
export const supplierIo = makeQueuedIoApi('/suppliers', 'supplier');
