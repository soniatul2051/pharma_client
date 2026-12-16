import { apiClient, unwrap, type PaginatedResult } from '@/shared/lib/apiClient';

export type ShortBookStatus = 'open' | 'ordered' | 'fulfilled' | 'dismissed';

export interface ShortBookEntry {
  _id: string;
  branchId: { _id: string; name: string } | string;
  medicineId?: { _id: string; name: string; genericName?: string } | string;
  medicineName: string;
  requestedQty: number;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  status: ShortBookStatus;
  createdBy?: { _id: string; name: string } | string;
  createdAt: string;
}

export const listShortBook = (params: {
  branchId?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) => unwrap<PaginatedResult<ShortBookEntry>>(apiClient.get('/short-book', { params }));

export const createShortBookEntry = (payload: {
  branchId: string;
  medicineId?: string;
  medicineName: string;
  requestedQty?: number;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
}) => unwrap<ShortBookEntry>(apiClient.post('/short-book', payload));

export const updateShortBookEntry = (
  id: string,
  payload: { requestedQty?: number; status?: ShortBookStatus; notes?: string },
) => unwrap<ShortBookEntry>(apiClient.patch(`/short-book/${id}`, payload));

export const deleteShortBookEntry = (id: string) =>
  unwrap<null>(apiClient.delete(`/short-book/${id}`));

export const exportShortBookCsv = async (params: { branchId?: string; status?: string }) => {
  const res = await apiClient.get('/short-book/export', {
    params: { ...params, format: 'csv' },
    responseType: 'blob',
  });
  return res.data as Blob;
};
