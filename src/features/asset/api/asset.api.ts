import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Asset, ColdChainLog, ExcursionBatch } from '@/shared/types';

export const listAssets = (branchId?: string) => unwrap<Asset[]>(apiClient.get('/assets', { params: branchId ? { branchId } : {} }));

export interface CreateAssetInput {
  branchId: string;
  name: string;
  type: string;
  purchaseDate?: string;
  warrantyExpiry?: string;
  maintenanceSchedule?: string;
  nextMaintenanceDate?: string;
  isColdChainUnit?: boolean;
}

export const createAsset = (payload: CreateAssetInput) => unwrap<Asset>(apiClient.post('/assets', payload));

export const updateAsset = (id: string, payload: Partial<CreateAssetInput> & { isActive?: boolean }) =>
  unwrap<Asset>(apiClient.patch(`/assets/${id}`, payload));

export const listColdChainLogs = (params: { batchId?: string; withinRange?: boolean } = {}) =>
  unwrap<ColdChainLog[]>(apiClient.get('/assets/cold-chain/logs', { params }));

export const ingestColdChainReading = (payload: { batchId: string; temperature: number; assetId?: string }) =>
  unwrap<ColdChainLog>(apiClient.post('/assets/cold-chain/readings', payload));

export const clearExcursion = (batchId: string) =>
  unwrap<unknown>(apiClient.patch(`/assets/cold-chain/batches/${batchId}/clear-excursion`, {}));

export const listExcursionBatches = (branchId?: string) =>
  unwrap<ExcursionBatch[]>(apiClient.get('/assets/cold-chain/excursions', { params: branchId ? { branchId } : {} }));
