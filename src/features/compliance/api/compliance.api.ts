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
