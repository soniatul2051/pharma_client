import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Salesman, CommissionReportRow } from '@/shared/types';

export const listSalesmen = () => unwrap<Salesman[]>(apiClient.get('/salesmen'));

export interface CreateSalesmanInput {
  userId: string;
  commissionRulePct: number;
  assignedRoute?: string;
}

export const createSalesman = (payload: CreateSalesmanInput) => unwrap<Salesman>(apiClient.post('/salesmen', payload));

export const updateSalesman = (id: string, payload: Partial<CreateSalesmanInput> & { isActive?: boolean }) =>
  unwrap<Salesman>(apiClient.patch(`/salesmen/${id}`, payload));

export const getCommissionReport = (params: { from?: string; to?: string } = {}) =>
  unwrap<CommissionReportRow[]>(apiClient.get('/salesmen/commission-report', { params }));
