import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { PaginatedResult, ScheduleType } from '@/shared/types';

export interface GlobalMedicine {
  _id: string;
  catalogCode: string;
  brandName: string;
  genericName: string;
  saltComposition: string;
  strength?: string;
  dosageForm: string;
  manufacturer: string;
  category?: string;
  therapeuticClass?: string;
  hsnCode?: string;
  gstPercent: number;
  scheduleType: ScheduleType;
  packSize?: string;
  baseUnit: string;
  unitConversions: Array<{ unit: string; factorToBase: number }>;
  barcodes: string[];
  isColdChain: boolean;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  version: number;
}

export const listGlobalMedicines = (params: {
  search?: string;
  approvalStatus?: string;
  page?: number;
  limit?: number;
} = {}) => unwrap<PaginatedResult<GlobalMedicine>>(apiClient.get('/global-medicines', { params }));

export const createGlobalMedicine = (payload: Partial<GlobalMedicine>) =>
  unwrap<GlobalMedicine>(apiClient.post('/global-medicines', payload));

export const reviewGlobalMedicine = (
  id: string,
  decision: 'approved' | 'rejected',
  rejectionReason?: string,
) =>
  unwrap<GlobalMedicine>(
    apiClient.patch(`/global-medicines/${id}/review`, { decision, rejectionReason }),
  );

export const adoptGlobalMedicine = (
  id: string,
  overrides: { lowStockThreshold?: number; rackLocation?: string } = {},
) =>
  unwrap<{ alreadyAdopted: boolean; medicine: unknown }>(
    apiClient.post(`/global-medicines/${id}/adopt`, overrides),
  );

export const findGlobalSubstitutes = (id: string) =>
  unwrap<GlobalMedicine[]>(apiClient.get(`/global-medicines/${id}/substitutes`));
