import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type {
  Medicine,
  Batch,
  ExpiringBatch,
  LowStockItem,
  PaginatedResult,
  StockAdjustmentType,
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

export type CreateMedicineInput = Omit<
  Medicine,
  '_id' | 'businessId' | 'medicineId' | 'isActive' | 'createdAt' | 'updatedAt'
>;

export const createMedicine = (payload: CreateMedicineInput) =>
  unwrap<Medicine>(apiClient.post('/medicines', payload));

export const updateMedicine = (id: string, payload: Partial<CreateMedicineInput> & { isActive?: boolean }) =>
  unwrap<Medicine>(apiClient.patch(`/medicines/${id}`, payload));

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
}

export const createBatch = (payload: CreateBatchInput) =>
  unwrap<Batch>(apiClient.post('/medicines/batches', payload));

export const listExpiringBatches = (branchId?: string, days?: number) =>
  unwrap<ExpiringBatch[]>(apiClient.get('/medicines/alerts/expiring', { params: { branchId, days } }));

export const listLowStockMedicines = (branchId?: string) =>
  unwrap<LowStockItem[]>(apiClient.get('/medicines/alerts/low-stock', { params: { branchId } }));

export interface StockAdjustmentInput {
  batchId: string;
  quantityDelta: number;
  type: StockAdjustmentType;
  reason: string;
}

export const adjustStock = (payload: StockAdjustmentInput) =>
  unwrap<Batch>(apiClient.post('/medicines/batches/adjust', payload));
