import { apiClient, unwrap } from '@/shared/lib/apiClient';

export interface DashboardSummary {
  todaysSales: number;
  todaysProfit: number;
  todaysInvoiceCount: number;
  pendingDues: { total: number; count: number };
  lowStockCount: number;
  expiringStockCount: number;
}

export const getDashboard = (branchId?: string) =>
  unwrap<DashboardSummary>(apiClient.get('/reports/dashboard', { params: branchId ? { branchId } : {} }));

export interface ProfitAndLoss {
  period: { from: string; to: string };
  revenue: number;
  cogs: number;
  grossProfit: number;
  totalExpenses: number;
  expensesByCategory: Record<string, number>;
  netProfit: number;
  invoiceCount: number;
}

export const getProfitAndLoss = (params: { from?: string; to?: string; branchId?: string }) =>
  unwrap<ProfitAndLoss>(apiClient.get('/reports/profit-loss', { params }));
