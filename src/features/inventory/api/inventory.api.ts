import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Medicine, Supplier, PaginatedResult } from '@/shared/types';

export interface InventoryOverviewRow {
  medicineId: string;
  name: string;
  genericName?: string;
  manufacturer?: string;
  category?: string;
  unit: string;
  createdAt: string;
  lowStockThreshold: number;
  totalQuantity: number;
  batchCount: number;
  nearestExpiry: string | null;
  stockValue: number;
  potentialValue: number;
  isLowStock: boolean;
}

export interface ListInventoryOverviewParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  branchId?: string;
  category?: string;
  search?: string;
  lowStockOnly?: boolean;
}

export const listInventoryOverview = (params: ListInventoryOverviewParams) =>
  unwrap<PaginatedResult<InventoryOverviewRow>>(apiClient.get('/inventory/overview', { params }));

export interface InventoryBatchRow {
  batchId: string;
  batchNo: string;
  branch: { _id: string; name: string };
  expiryDate: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  rackLocation?: string;
  isTemperatureExcursion: boolean;
  supplier: { _id: string; supplierId?: string; name: string; phone?: string } | null;
  lastPurchaseDate: string | null;
}

export interface MedicineInventoryDetail {
  medicine: Medicine;
  summary: {
    totalQuantity: number;
    batchCount: number;
    stockValue: number;
    potentialValue: number;
    nearestExpiry: string | null;
    isLowStock: boolean;
  };
  batches: InventoryBatchRow[];
}

export const getMedicineInventoryDetail = (medicineId: string, branchId?: string) =>
  unwrap<MedicineInventoryDetail>(apiClient.get(`/inventory/medicines/${medicineId}`, { params: { branchId } }));

export interface SupplierStockRow {
  supplier: Supplier;
  medicineCount: number;
  currentStockQty: number;
  currentStockValue: number;
  lastSupplyDate: string | null;
  totalUnitsSupplied: number;
}

export const listSupplierStock = (params: { search?: string; page?: number; limit?: number }) =>
  unwrap<PaginatedResult<SupplierStockRow>>(apiClient.get('/inventory/suppliers', { params }));

export interface SupplierInventoryMedicineRow {
  medicineId: string;
  name: string;
  genericName?: string;
  category?: string;
  unit: string;
  currentStockQty: number;
  currentStockValue: number;
  lastPurchasePrice: number | null;
  lastPurchaseDate: string | null;
  lastBatchNo: string | null;
}

export interface SupplierInventoryDetail {
  supplier: Supplier;
  summary: { medicineCount: number; totalStockQty: number; totalStockValue: number };
  medicines: SupplierInventoryMedicineRow[];
}

export const getSupplierInventoryDetail = (supplierId: string) =>
  unwrap<SupplierInventoryDetail>(apiClient.get(`/inventory/suppliers/${supplierId}`));
