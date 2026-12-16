import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { PurchaseOrder, PurchaseOrderStatus, StockEntry, PaginatedResult, ExtractedBill } from '@/shared/types';

export const listPurchaseOrders = (params: { status?: PurchaseOrderStatus; branchId?: string; supplierId?: string; page?: number; limit?: number }) =>
  unwrap<PaginatedResult<PurchaseOrder>>(apiClient.get('/purchase-orders', { params }));

export const getPurchaseOrder = (id: string) => unwrap<PurchaseOrder>(apiClient.get(`/purchase-orders/${id}`));

export const listStockEntriesForPO = (id: string) => unwrap<StockEntry[]>(apiClient.get(`/purchase-orders/${id}/stock-entries`));

export interface CreatePurchaseOrderInput {
  branchId: string;
  supplierId: string;
  items: { medicineId: string; quantity: number; rate: number }[];
  expectedDate?: string;
  notes?: string;
}

export const createPurchaseOrder = (payload: CreatePurchaseOrderInput) =>
  unwrap<PurchaseOrder>(apiClient.post('/purchase-orders', payload));

export interface GoodsReceivedInput {
  purchaseOrderId?: string;
  branchId: string;
  supplierId: string;
  medicineId: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  freeQuantity?: string;
  supplierInvoiceNo?: string;
  supplierInvoiceDate?: string;
  gstPercent?: number;
  isInterState?: boolean;
  allowRateVarianceOverride?: boolean;
}

export const goodsReceivedNote = (payload: GoodsReceivedInput, idempotencyKey?: string) =>
  unwrap<StockEntry>(
    apiClient.post('/purchase-orders/goods-received', payload, {
      headers: {
        'Idempotency-Key': idempotencyKey || crypto.randomUUID(),
      },
    }),
  );

export interface PurchaseReturnInput {
  batchId: string;
  quantity: number;
  reason: string;
}

export const purchaseReturn = (payload: PurchaseReturnInput) =>
  unwrap<StockEntry>(apiClient.post('/purchase-orders/returns', payload));

export const listPurchaseReturns = (params: { supplierId?: string; branchId?: string } = {}) =>
  unwrap<StockEntry[]>(apiClient.get('/purchase-orders/returns', { params }));

// FR-6.3: read a photographed/scanned supplier bill and extract line items —
// see medical/backend billExtraction.service.ts. `files` can be several page
// photos, a multi-page PDF, or a mix — the backend combines all pages into
// one read. Every extracted row is reviewed/edited in the UI before
// confirmBillImport writes anything.
export const extractBill = (files: File[]) => {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));
  // Vision extraction (and PDF-to-image conversion) routinely takes longer
  // than the shared client's 15s default, more so with multiple pages —
  // override per-request rather than raise the global timeout, which would
  // just mask slow/broken calls elsewhere.
  return unwrap<ExtractedBill>(apiClient.post('/purchase-orders/bill-import/extract', form, { timeout: 90000 }));
};

export interface ConfirmBillImportItem {
  medicineId: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  freeQuantity?: string | null;
}

export interface ConfirmBillImportResult {
  created: number;
  failed: number;
  errors: { row: number; message: string }[];
}

export const confirmBillImport = (payload: { supplierId: string; branchId: string; items: ConfirmBillImportItem[] }) =>
  unwrap<ConfirmBillImportResult>(apiClient.post('/purchase-orders/bill-import/confirm', payload));

// FR-2.11: auto-drafts POs for anything at/below its reorder threshold — never
// auto-sends, an Admin still has to approve each draft (approvePurchaseOrder below).
export interface AutoReorderResult {
  draftsCreated: number;
  itemsIncluded: number;
  skippedNoSupplierHistory: { medicineId: string; medicineName: string }[];
}

export const autoGeneratePOs = (branchId?: string) =>
  unwrap<AutoReorderResult>(apiClient.post('/purchase-orders/auto-generate', {}, { params: branchId ? { branchId } : {} }));

export const approvePurchaseOrder = (id: string) =>
  unwrap<PurchaseOrder>(apiClient.patch(`/purchase-orders/${id}/approve`, {}));

// FR-3.4: printable delivery challan PDF for a purchase return shipped back to a supplier.
export const getReturnDispatchNote = async (stockEntryId: string) => {
  const res = await apiClient.get(`/purchase-orders/returns/${stockEntryId}/dispatch-note`, { responseType: 'blob' });
  return res.data as Blob;
};

// FR-6.5 / GST: debit note PDF for a purchase return — the supplier-side tax
// document (taxable value + GST reversed), distinct from the goods-movement challan.
export const getDebitNote = async (stockEntryId: string) => {
  const res = await apiClient.get(`/purchase-orders/returns/${stockEntryId}/debit-note`, { responseType: 'blob' });
  return res.data as Blob;
};
