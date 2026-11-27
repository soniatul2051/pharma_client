import { apiClient, unwrap } from '@/shared/lib/apiClient';

export interface ReorderSuggestion {
  medicineId: string;
  medicineName: string;
  genericName?: string;
  unit: string;
  currentStock: number;
  qtySold30d: number;
  avgDailySales: number;
  estimatedRate: number;
  suggestedSupplier: { _id: string; name: string } | null;
  safetyStock: number;
  reorderPoint: number;
  suggestedQty: number;
  daysOfCover: number;
  urgency: 'critical' | 'high' | 'medium' | 'low';
}

export interface PurchaseAssistantResponse {
  suggestions: ReorderSuggestion[];
  narration: string;
  usedExternalAi: boolean;
}

export interface ExpiryRiskItem {
  batchId: string;
  batchNo: string;
  medicineId: string;
  medicineName: string;
  branchName: string;
  expiryDate: string;
  daysToExpiry: number;
  quantity: number;
  avgDailySales: number;
  projectedSellableQty: number;
  projectedUnsoldQty: number;
  atRiskValue: number;
  riskScore: number;
  recommendation: 'return_to_supplier' | 'inter_branch_transfer' | 'discount_clearance' | 'monitor';
}

export interface ExpiryRiskResponse {
  totalAtRiskValue: number;
  items: ExpiryRiskItem[];
  narration: string;
  usedExternalAi: boolean;
}

export interface DemandForecastResponse {
  medicineName: string;
  granularity: 'weekly' | 'monthly';
  periods: { period: string; quantity: number; revenue: number }[];
  forecast: number[];
  movingAverage: number;
  trendSlope: number;
  mapeEstimate: number | null;
  narration: string;
  usedExternalAi: boolean;
}

export interface NlReportResponse {
  plan: { intent: string; periodDays: number; limit: number; explanation: string };
  summary: Record<string, unknown>;
  rows: Record<string, unknown>[];
  usedExternalAi: boolean;
}

export interface BusinessAssistantResponse {
  metrics: {
    period: string;
    revenue: number;
    invoiceCount: number;
    newDues: number;
    totalPendingDues?: number;
    unpaidInvoiceCount?: number;
    customersWithPendingDuesCount?: number;
    batchesExpiringIn60d: number;
  };
  reply: string;
  usedExternalAi: boolean;
}

export interface AiUsageResponse {
  monthKey: string;
  usedThisMonth: number;
  monthlyLimit: number;
  piiMinimization: boolean;
  aiEnabled: boolean;
}

export const getPurchaseAssistant = (params?: { branchId?: string; leadTimeDays?: number; safetyDays?: number }) =>
  unwrap<PurchaseAssistantResponse>(apiClient.get('/ai/purchase-assistant', { params }));

export const createDraftPo = (payload: {
  branchId: string;
  supplierId: string;
  items: { medicineId: string; quantity: number; rate: number }[];
  notes?: string;
}) => unwrap(apiClient.post('/ai/purchase-assistant/draft-po', payload));

export const getExpiryRisk = (params?: { branchId?: string; horizonDays?: number }) =>
  unwrap<ExpiryRiskResponse>(apiClient.get('/ai/expiry-risk', { params }));

export const getDemandForecast = (params?: {
  branchId?: string;
  medicineId?: string;
  granularity?: 'weekly' | 'monthly';
  horizonPeriods?: number;
}) => unwrap<DemandForecastResponse>(apiClient.get('/ai/demand-forecast', { params }));

export interface AiCommandRecipient {
  customerId: string | null;
  customerName: string;
  phone: string;
  unpaidInvoices: number;
  invoiceNumbers: string;
  pendingAmount: number;
  message: string;
  whatsappUrl: string | null;
  status: 'ready' | 'missing_phone' | 'sent' | 'failed' | 'skipped_no_phone';
  error?: string;
}

export interface AiCommandPurchaseRow {
  medicineId: string;
  medicineName: string;
  unit: string;
  currentStock: number;
  reorderPoint: number;
  daysOfCover: number;
  suggestedQty: number;
  estimatedRate: number;
  estimatedCost: number;
  urgency: 'critical' | 'high' | 'medium' | 'low';
  supplierId: string | null;
  supplierName: string;
}

export interface AiCommandResponse {
  action: 'send_pending_whatsapp' | 'create_low_stock_purchase_report' | 'report_only';
  executed: boolean;
  explanation: string;
  narration?: string;
  summary: Record<string, unknown>;
  recipients?: AiCommandRecipient[];
  rows?: AiCommandPurchaseRow[] | Record<string, unknown>[];
  createdDraftPos?: Array<{ poId: string; poNumber?: string; supplierName: string; itemCount: number }>;
  plan?: { intent: string; periodDays: number; limit: number; explanation: string };
  usedExternalAi: boolean;
}

export const runNlReport = (payload: { question: string; branchId?: string }) =>
  unwrap<NlReportResponse>(apiClient.post('/ai/nl-report', payload));

export const runAiCommand = (payload: { prompt: string; branchId?: string; confirm?: boolean }) =>
  unwrap<AiCommandResponse>(apiClient.post('/ai/command', payload));

export const askBusinessAssistant = (payload: { period?: 'daily' | 'weekly'; question?: string; branchId?: string }) =>
  unwrap<BusinessAssistantResponse>(apiClient.post('/ai/business-assistant', payload));

export const getAiUsage = () => unwrap<AiUsageResponse>(apiClient.get('/ai/usage'));

export const updateAiConfig = (payload: { monthlyLimit?: number; piiMinimization?: boolean; aiEnabled?: boolean }) =>
  unwrap(apiClient.put('/ai/config', payload));
