import { apiClient, unwrap } from '@/shared/lib/apiClient';

export interface GstrSummaryRow {
  gstPercent: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export const getGstrSummary = (params: { from?: string; to?: string }) =>
  unwrap<{ invoiceCount: number; summary: GstrSummaryRow[] }>(apiClient.get('/compliance/gstr-summary', { params }));

export interface EwayBillRow {
  invNo?: string;
  date: string;
  buyer: string;
  buyerAddress?: unknown;
  isInterState: boolean;
  grandTotal: number;
  hsnSummary: { medicine: string; quantity: number; taxableValue: number }[];
}

export const getEwayBillExport = (params: { threshold?: number; from?: string; to?: string }) =>
  unwrap<EwayBillRow[]>(apiClient.get('/compliance/eway-bill-export', { params }));

export interface LicenseAlert {
  scope: 'business' | 'branch';
  name: string;
  type: 'drugLicense' | 'shopLicense' | 'gstRegistration';
  expiry: string;
}

export const getLicenseExpiryAlerts = (days = 90) =>
  unwrap<LicenseAlert[]>(apiClient.get('/compliance/license-expiry', { params: { days } }));

export interface ArchiveEntry {
  type: 'invoice' | 'credit_note' | 'purchase_bill';
  id: string;
  reference: string;
  date: string;
  amount: number;
}

export const searchArchive = (q: string) =>
  unwrap<{ invoices: ArchiveEntry[]; creditNotes: ArchiveEntry[]; purchaseBills: ArchiveEntry[] }>(
    apiClient.get('/compliance/archive/search', { params: { q } }),
  );

// PI-20 / FR-13.5: Schedule H / H1 / X / narcotic sale register.
export type RegisterSchedule = 'H' | 'H1' | 'X' | 'NARCOTIC';

export interface ScheduleRegisterRow {
  date: string;
  invoiceId: string;
  invNo: string;
  branchName: string;
  patientName: string;
  patientPhone?: string;
  doctorName?: string;
  prescriptionNo?: string;
  medicineName: string;
  scheduleType: RegisterSchedule;
  batchNo: string;
  expiryDate?: string;
  quantity: number;
  returnedQuantity: number;
  unit?: string;
  soldBy: string;
}

export interface ScheduleRegister {
  business: { name: string; drugLicenseNo?: string; gstin?: string };
  branch?: { name: string; drugLicenseNo?: string };
  from: string;
  to: string;
  schedules: RegisterSchedule[];
  rows: ScheduleRegisterRow[];
  truncated: boolean;
}

export interface ScheduleRegisterParams {
  from?: string;
  to?: string;
  branchId?: string;
  schedules?: string;
}

export const getScheduleRegister = (params: ScheduleRegisterParams) =>
  unwrap<ScheduleRegister>(apiClient.get('/compliance/schedule-register', { params }));

export type RegisterExportFormat = 'xlsx' | 'csv' | 'pdf';

export const exportScheduleRegister = async (params: ScheduleRegisterParams, format: RegisterExportFormat) => {
  const res = await apiClient.get('/compliance/schedule-register/export', {
    params: { ...params, format },
    responseType: 'blob',
  });
  return res.data as Blob;
};
