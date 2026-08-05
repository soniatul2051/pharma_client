import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Invoice, SalesReturn, PaymentMode, PaginatedResult } from '@/shared/types';

export interface ListInvoicesParams {
  branchId?: string;
  customerId?: string;
  from?: string;
  to?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const listInvoices = (params: ListInvoicesParams) =>
  unwrap<PaginatedResult<Invoice>>(apiClient.get('/invoices', { params }));

export type InvoiceExportFormat = 'excel' | 'csv' | 'pdf';

export const exportInvoices = async (params: Omit<ListInvoicesParams, 'page' | 'limit'>, format: InvoiceExportFormat) => {
  const res = await apiClient.get('/invoices/export', { params: { ...params, format }, responseType: 'blob' });
  return res.data as Blob;
};

export interface InvoiceImportRow {
  medicineName: string;
  quantity: number;
  discountPct?: number;
  customerName?: string;
  customerPhone?: string;
  paymentMode?: string;
  amountPaid?: number;
  prescriptionNo?: string;
  doctorName?: string;
  buyerIdProof?: string;
}

export interface BulkImportResult {
  created: number;
  failed: number;
  errors: { row: number; message: string }[];
}

export const bulkImportInvoices = (branchId: string, rows: InvoiceImportRow[]) =>
  unwrap<BulkImportResult>(apiClient.post('/invoices/bulk-import', { branchId, rows }));

export const getInvoice = (id: string) => unwrap<Invoice>(apiClient.get(`/invoices/${id}`));

export interface InvoiceItemInput {
  medicineId: string;
  quantity: number;
  discountPct?: number;
  prescriptionNo?: string;
  doctorName?: string;
  buyerIdProof?: string;
}

export interface CreateInvoiceInput {
  branchId: string;
  customerId?: string;
  items: InvoiceItemInput[];
  paymentSplits: { mode: PaymentMode; amount: number }[];
  prescriptionRef?: string;
  allowExpiredOverride?: boolean;
  overrideReason?: string;
  redeemLoyaltyPoints?: number;
  roundOff?: number;
  notes?: string;
  isWholesale?: boolean;
  salesmanId?: string;
  allowCreditLimitOverride?: boolean;
  creditLimitOverrideReason?: string;
}

export const createInvoice = (payload: CreateInvoiceInput) =>
  unwrap<Invoice>(apiClient.post('/invoices', payload));

export interface CreateDraftInvoiceInput {
  branchId: string;
  customerId?: string;
  items: InvoiceItemInput[];
  prescriptionRef?: string;
  notes?: string;
  estimatedTotal?: number;
}

export const createDraftInvoice = (payload: CreateDraftInvoiceInput) =>
  unwrap<Invoice>(apiClient.post('/invoices/draft', payload));

export interface ConfirmDraftInvoiceInput {
  paymentSplits: { mode: PaymentMode; amount: number }[];
  allowExpiredOverride?: boolean;
  overrideReason?: string;
  redeemLoyaltyPoints?: number;
  roundOff?: number;
}

export const confirmDraftInvoice = (invoiceId: string, payload: ConfirmDraftInvoiceInput) =>
  unwrap<Invoice>(apiClient.post(`/invoices/${invoiceId}/confirm`, payload));

export const cancelInvoice = (invoiceId: string, reason: string) =>
  unwrap<Invoice>(apiClient.post(`/invoices/${invoiceId}/cancel`, { reason }));

export interface CreateSalesReturnInput {
  items: { batchId: string; quantity: number }[];
  reason: string;
}

export const createSalesReturn = (invoiceId: string, payload: CreateSalesReturnInput) =>
  unwrap<SalesReturn>(apiClient.post(`/invoices/${invoiceId}/returns`, payload));

export const listSalesReturns = (params: { branchId?: string; customerId?: string } = {}) =>
  unwrap<SalesReturn[]>(apiClient.get('/invoices/returns', { params }));

export const listSalesReturnsForInvoice = (invoiceId: string) =>
  unwrap<SalesReturn[]>(apiClient.get(`/invoices/${invoiceId}/returns`));

export const generateEInvoice = (invoiceId: string) =>
  unwrap<{ irn: string; qrCode: string }>(apiClient.post(`/invoices/${invoiceId}/e-invoice`));

export interface NarcoticsRegisterEntry {
  _id: string;
  invoiceId: string;
  medicineId: { _id: string; name: string; scheduleType: string };
  quantity: number;
  prescriptionNo: string;
  doctorName: string;
  buyerName: string;
  buyerIdProof: string;
  createdAt: string;
}

export const listNarcoticsRegister = (params: { branchId?: string; from?: string; to?: string } = {}) =>
  unwrap<NarcoticsRegisterEntry[]>(apiClient.get('/invoices/narcotics-register', { params }));
