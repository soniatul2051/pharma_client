import { apiClient, unwrap } from '@/shared/lib/apiClient';

export interface StockAuditItem {
  batchId: string;
  medicineName: string;
  batchNo: string;
  barcode?: string;
  rackLocation?: string;
  expectedQty?: number;
  countedQty?: number;
  varianceQty: number;
  varianceValue: number;
  discrepancyReason: 'none' | 'missing' | 'damaged' | 'expired' | 'found';
}

export interface StockAuditRecord {
  _id: string;
  auditNumber: string;
  scope: 'full' | 'partial' | 'category' | 'rack' | 'batch';
  blindMode: boolean;
  isCycleCount: boolean;
  status: string;
  totalVarianceValue: number;
  items: StockAuditItem[];
  createdAt: string;
}

export const listAudits = (branchId?: string) =>
  unwrap<StockAuditRecord[]>(apiClient.get('/stock-audits', { params: branchId ? { branchId } : {} }));

export const getAudit = (id: string) =>
  unwrap<StockAuditRecord>(apiClient.get(`/stock-audits/${id}`));

export const createAudit = (payload: {
  branchId: string;
  scope: 'full' | 'partial' | 'category' | 'rack' | 'batch';
  category?: string;
  rackLocation?: string;
  blindMode?: boolean;
  isCycleCount?: boolean;
}) => unwrap<StockAuditRecord>(apiClient.post('/stock-audits', payload));

export const saveCounts = (
  id: string,
  counts: Array<{ batchId: string; countedQty: number; discrepancyReason?: string }>,
  submit = false,
) => unwrap<StockAuditRecord>(apiClient.patch(`/stock-audits/${id}/counts`, { counts }, { params: { submit } }));

export const reviewAudit = (id: string, decision: 'review' | 'approve' | 'recount' | 'reject') =>
  unwrap<StockAuditRecord>(apiClient.patch(`/stock-audits/${id}/review/${decision}`, {}));

export const applyAdjustments = (id: string) =>
  unwrap<StockAuditRecord>(apiClient.post(`/stock-audits/${id}/adjust`, {}));

export const closeAudit = (id: string) =>
  unwrap<StockAuditRecord>(apiClient.post(`/stock-audits/${id}/close`, {}));

export const exportVarianceReport = async (id: string, format: 'excel' | 'csv' | 'pdf') => {
  const res = await apiClient.get(`/stock-audits/${id}/export`, {
    params: { format },
    responseType: 'blob',
  });
  return res.data as Blob;
};
