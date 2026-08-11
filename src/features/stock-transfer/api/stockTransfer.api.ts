import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { StockTransfer, StockTransferStatus } from '@/shared/types';

export const listTransfers = (params: { status?: StockTransferStatus; branchId?: string } = {}) =>
  unwrap<StockTransfer[]>(apiClient.get('/stock-transfers', { params }));

export interface CreateStockTransferInput {
  fromBranchId: string;
  toBranchId: string;
  items: { medicineId: string; batchId: string; quantity: number }[];
  notes?: string;
}

export const createTransfer = (payload: CreateStockTransferInput) =>
  unwrap<StockTransfer>(apiClient.post('/stock-transfers', payload));

export const approveTransfer = (id: string) => unwrap<StockTransfer>(apiClient.patch(`/stock-transfers/${id}/approve`));
export const rejectTransfer = (id: string) => unwrap<StockTransfer>(apiClient.patch(`/stock-transfers/${id}/reject`));
export const dispatchTransfer = (id: string) => unwrap<StockTransfer>(apiClient.patch(`/stock-transfers/${id}/dispatch`));
export const receiveTransfer = (id: string) => unwrap<StockTransfer>(apiClient.patch(`/stock-transfers/${id}/receive`));

// FR-3.4: printable delivery challan PDF for this transfer.
export const getTransferDispatchNote = async (id: string) => {
  const res = await apiClient.get(`/stock-transfers/${id}/dispatch-note`, { responseType: 'blob' });
  return res.data as Blob;
};
