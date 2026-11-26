import { apiClient, unwrap } from '@/shared/lib/apiClient';

export interface CashRegisterRecord {
  _id: string;
  branchId: { _id: string; name: string } | string;
  name: string;
  code: string;
  isActive: boolean;
}

export interface CashShiftRecord {
  _id: string;
  shiftNumber: string;
  registerId: { _id: string; name: string; code: string } | string;
  cashierId: { _id: string; name: string } | string;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  paymentSummary: { cash: number; upi: number; card: number; wallet: number; credit: number };
  cashRefunds: number;
  expectedCash: number;
  actualCash?: number;
  discrepancy: number;
  discrepancyStatus: 'none' | 'pending' | 'approved' | 'rejected';
  transactions: Array<{ _id: string; type: 'cash_in' | 'cash_out'; amount: number; reason: string; createdAt: string }>;
}

export const listRegisters = (branchId?: string) =>
  unwrap<CashRegisterRecord[]>(apiClient.get('/cash-registers', { params: branchId ? { branchId } : {} }));

export const createRegister = (payload: { branchId: string; name: string; code: string }) =>
  unwrap<CashRegisterRecord>(apiClient.post('/cash-registers', payload));

export const listShifts = (params: { branchId?: string; status?: string } = {}) =>
  unwrap<CashShiftRecord[]>(apiClient.get('/cash-registers/shifts', { params }));

export const openShift = (payload: { registerId: string; openingCash: number }) =>
  unwrap<CashShiftRecord>(apiClient.post('/cash-registers/shifts/open', payload));

export const addCashTransaction = (
  shiftId: string,
  payload: { type: 'cash_in' | 'cash_out'; amount: number; reason: string },
) => unwrap<CashShiftRecord>(apiClient.post(`/cash-registers/shifts/${shiftId}/transactions`, payload));

export const closeShift = (
  shiftId: string,
  payload: { denominations: Array<{ denomination: number; count: number }>; handoverNote?: string },
) => unwrap<CashShiftRecord>(apiClient.post(`/cash-registers/shifts/${shiftId}/close`, payload));

export const approveDiscrepancy = (shiftId: string, decision: 'approved' | 'rejected', note?: string) =>
  unwrap<CashShiftRecord>(apiClient.patch(`/cash-registers/shifts/${shiftId}/discrepancy`, { decision, note }));

export const reopenShift = (shiftId: string, reason: string) =>
  unwrap<CashShiftRecord>(apiClient.post(`/cash-registers/shifts/${shiftId}/reopen`, { reason }));
