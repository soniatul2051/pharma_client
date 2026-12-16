import { apiClient, unwrap } from '@/shared/lib/apiClient';
import { makeQueuedIoApi } from '@/shared/lib/queuedIo';
import type {
  Medicine,
  Batch,
  ExpiringBatch,
  LowStockItem,
  OverstockItem,
  MedicineSupplierRow,
  PaginatedResult,
  StockAdjustmentType,
  StockLedgerEntry,
} from '@/shared/types';

export interface ListMedicinesParams {
  search?: string;
  page?: number;
  limit?: number;
}

export const listMedicines = (params: ListMedicinesParams) =>
  unwrap<PaginatedResult<Medicine>>(apiClient.get('/medicines', { params }));

export const getMedicine = (id: string) => unwrap<Medicine>(apiClient.get(`/medicines/${id}`));

export const getSubstitutes = (id: string) => unwrap<Medicine[]>(apiClient.get(`/medicines/${id}/substitutes`));

// Price/supplier comparison — every distributor who has sold this medicine, business-wide.
export const getMedicineSuppliers = (id: string) =>
  unwrap<MedicineSupplierRow[]>(apiClient.get(`/medicines/${id}/suppliers`));

export type CreateMedicineInput = Omit<
  Medicine,
  '_id' | 'businessId' | 'medicineId' | 'isActive' | 'createdAt' | 'updatedAt'
>;

export const createMedicine = (payload: CreateMedicineInput) =>
  unwrap<Medicine>(apiClient.post('/medicines', payload));

export const updateMedicine = (id: string, payload: Partial<CreateMedicineInput> & { isActive?: boolean }) =>
  unwrap<Medicine>(apiClient.patch(`/medicines/${id}`, payload));

export const deleteMedicine = (id: string) => unwrap<null>(apiClient.delete(`/medicines/${id}`));

export interface BulkImportRow {
  name?: string;
  genericName?: string;
  manufacturer?: string;
  category?: string;
  unit?: string;
  hsnCode?: string;
  gstPercent?: number;
  barcode?: string;
}

export interface BulkImportResult {
  created: number;
  failed: number;
  errors: { row: number; message: string }[];
}

export const bulkImportMedicines = (rows: BulkImportRow[]) =>
  unwrap<BulkImportResult>(apiClient.post('/medicines/bulk-import', { rows }));

export const listBatchesForMedicine = (medicineId: string, branchId?: string) =>
  unwrap<Batch[]>(apiClient.get(`/medicines/${medicineId}/batches`, { params: { branchId } }));

export interface CreateBatchInput {
  medicineId: string;
  branchId: string;
  batchNo: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  rackLocation?: string;
  freeQuantity?: string;
}

export const createBatch = (payload: CreateBatchInput) =>
  unwrap<Batch>(apiClient.post('/medicines/batches', payload));

export const listExpiringBatches = (branchId?: string, days?: number) =>
  unwrap<ExpiringBatch[]>(apiClient.get('/medicines/alerts/expiring', { params: { branchId, days } }));

export const listLowStockMedicines = (branchId?: string) =>
  unwrap<LowStockItem[]>(apiClient.get('/medicines/alerts/low-stock', { params: { branchId } }));

export const listOverstockMedicines = (branchId?: string) =>
  unwrap<OverstockItem[]>(apiClient.get('/medicines/alerts/overstock', { params: { branchId } }));

export interface StockAdjustmentInput {
  batchId: string;
  quantityDelta: number;
  type: StockAdjustmentType;
  reason: string;
}

export const adjustStock = (payload: StockAdjustmentInput) =>
  unwrap<Batch>(apiClient.post('/medicines/batches/adjust', payload));

export interface StockLedgerParams {
  branchId?: string;
  medicineId?: string;
  batchId?: string;
  type?: string; // comma-separated StockAdjustmentType values
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const listStockLedger = (params: StockLedgerParams) =>
  unwrap<PaginatedResult<StockLedgerEntry>>(apiClient.get('/medicines/stock-ledger', { params }));

/**
 * Queued bulk import + export for batches (opening stock) — distinct from the
 * medicine-master flow above: rows are stock, resolved to an existing medicine
 * by MED code or name, and always held by a branch.
 *
 * Export filters: branchId (or 'all'), medicineId, expiringInDays, inStock, isActive.
 */
export const batchIo = makeQueuedIoApi('/medicines/batches', 'stock-batch');

/** Queued medicine-master import + export, as the shared client. */
export const medicineIo = makeQueuedIoApi('/medicines', 'medicine');
