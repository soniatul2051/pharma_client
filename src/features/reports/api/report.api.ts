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

export type PLExportFormat = 'excel' | 'csv' | 'pdf' | 'tally';

// FR-12.6: P&L export — Excel/CSV/PDF for a human, or a Tally-compatible XML
// voucher import for accountants who keep books in Tally.
export const exportProfitAndLoss = async (params: { from?: string; to?: string; branchId?: string }, format: PLExportFormat) => {
  const res = await apiClient.get('/reports/profit-loss/export', { params: { ...params, format }, responseType: 'blob' });
  return res.data as Blob;
};

export interface SalesReport {
  period: { from: string; to: string };
  summary: { revenue: number; invoiceCount: number; qtySold: number; avgBillValue: number };
  byDay: { date: string; revenue: number; invoices: number }[];
  byBranch: { branchId: string; branchName: string; revenue: number; invoices: number }[];
  topMedicines: { medicineId: string; medicineName: string; qty: number; revenue: number }[];
}

export const getSalesReport = (params: { from?: string; to?: string; branchId?: string; medicineId?: string; customerId?: string }) =>
  unwrap<SalesReport>(apiClient.get('/reports/sales', { params }));

export interface PurchaseReport {
  period: { from: string; to: string };
  summary: { totalAmount: number; poCount: number };
  bySupplier: { supplierId: string; supplierName: string; amount: number; poCount: number }[];
  byMedicine: { medicineId: string; medicineName: string; qty: number; amount: number }[];
}

export const getPurchaseReport = (params: { from?: string; to?: string; branchId?: string; supplierId?: string; medicineId?: string }) =>
  unwrap<PurchaseReport>(apiClient.get('/reports/purchases', { params }));

export interface StockReport {
  summary: {
    totalStockValue: number;
    totalPotentialRevenue: number;
    totalUnits: number;
    skuCount: number;
    lowStockCount: number;
    expiringCount: number;
  };
  byCategory: { category: string; stockValue: number; potentialRevenue: number; units: number; skuCount: number }[];
  byBranch: { branchId: string; branchName: string; stockValue: number; units: number }[];
}

export const getStockReport = (params: { branchId?: string; category?: string }) =>
  unwrap<StockReport>(apiClient.get('/reports/stock', { params }));

export interface MoverRow {
  medicineId: string;
  medicineName: string;
  qty: number;
  revenue: number;
  currentStock: number;
}

export interface MoversReport {
  period: { from: string; to: string };
  fastMovers: MoverRow[];
  slowMovers: MoverRow[];
  deadStock: { medicineId: string; medicineName: string; currentStock: number }[];
}

export const getMoversReport = (params: { from?: string; to?: string; branchId?: string }) =>
  unwrap<MoversReport>(apiClient.get('/reports/movers', { params }));

export interface BranchPerformance {
  period: { from: string; to: string };
  branches: { branchId: string; branchName: string; revenue: number; grossProfit: number; invoices: number; avgBillValue: number }[];
}

export const getBranchPerformance = (params: { from?: string; to?: string }) =>
  unwrap<BranchPerformance>(apiClient.get('/reports/branch-performance', { params }));
