import { apiClient, unwrap } from '@/shared/lib/apiClient';

export interface RecallRecord {
  _id: string;
  recallNumber: string;
  medicineId: string;
  medicineName: string;
  batchNo: string;
  manufacturer?: string;
  reason: string;
  severity: 'class_i' | 'class_ii' | 'class_iii';
  status: string;
  affectedBranchIds: Array<{ _id: string; name: string } | string>;
  affectedStockQty: number;
  affectedInvoiceIds: string[];
  resolutionMethod?: 'returned_to_supplier' | 'disposed';
  createdAt: string;
}

export const listRecalls = (status?: string) =>
  unwrap<RecallRecord[]>(apiClient.get('/recalls', { params: status ? { status } : {} }));

export const createRecall = (payload: {
  medicineId: string;
  batchNo: string;
  reason: string;
  severity: 'class_i' | 'class_ii' | 'class_iii';
}) => unwrap<RecallRecord>(apiClient.post('/recalls', payload));

export const transitionRecall = (
  id: string,
  action: 'verify' | 'block-sale' | 'quarantine' | 'close',
) => unwrap<RecallRecord>(apiClient.patch(`/recalls/${id}/${action}`, {}));

export const resolveRecall = (
  id: string,
  resolutionMethod: 'returned_to_supplier' | 'disposed',
  resolutionNotes?: string,
) => unwrap<RecallRecord>(apiClient.patch(`/recalls/${id}/resolve`, { resolutionMethod, resolutionNotes }));
