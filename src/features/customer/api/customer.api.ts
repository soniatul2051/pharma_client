import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type {
  Customer,
  LedgerEntry,
  PaginatedResult,
  Address,
  InsurancePolicy,
  CustomerGender,
  CustomerSource,
  CustomerDocuments,
  CommunicationPreferences,
} from '@/shared/types';

export interface ListCustomersParams {
  search?: string;
  page?: number;
  limit?: number;
  isWholesale?: boolean;
}

export const listCustomers = (params: ListCustomersParams) =>
  unwrap<PaginatedResult<Customer>>(apiClient.get('/customers', { params }));

export const getCustomer = (id: string) => unwrap<Customer>(apiClient.get(`/customers/${id}`));

export const getCustomerLedger = (id: string) => unwrap<LedgerEntry[]>(apiClient.get(`/customers/${id}/ledger`));

export const getPendingDues = (sortBy: 'amount' | 'age' = 'amount') =>
  unwrap<Customer[]>(apiClient.get('/customers/pending-dues', { params: { sortBy } }));

export interface CustomerStats {
  total: number;
  active: number;
  inactive: number;
  receivable: number;
  payable: number;
}

export const getCustomerStats = () => unwrap<CustomerStats>(apiClient.get('/customers/stats'));

export interface ReferralEntry {
  _id: string;
  name: string;
  phone: string;
  customerId?: string;
  totalOrders: number;
  createdAt: string;
  rewarded: boolean;
}

export const getCustomerReferrals = (id: string) => unwrap<ReferralEntry[]>(apiClient.get(`/customers/${id}/referrals`));

export interface CustomerInput {
  name: string;
  phone: string;
  email?: string;
  address?: Address;
  doctorId?: string;
  dob?: string;
  anniversaryDate?: string;
  gender?: CustomerGender;
  altPhone?: string;
  whatsappNumber?: string;
  altEmail?: string;
  occupation?: string;
  customerTypeId?: string;
  source?: CustomerSource;
  documents?: CustomerDocuments;
  communicationPreferences?: CommunicationPreferences;
  notes?: string;
  tags?: string[];
  referralCode?: string;
  isWholesale?: boolean;
  creditLimit?: number;
}

export const createCustomer = (payload: CustomerInput) => unwrap<Customer>(apiClient.post('/customers', payload));

export interface UpdateCustomerInput extends Partial<Omit<CustomerInput, 'phone' | 'referralCode'>> {
  isActive?: boolean;
  insurancePolicy?: InsurancePolicy;
}

export const updateCustomer = (id: string, payload: UpdateCustomerInput) =>
  unwrap<Customer>(apiClient.patch(`/customers/${id}`, payload));

export const deleteCustomer = (id: string) => unwrap<null>(apiClient.delete(`/customers/${id}`));

export const bulkDeleteCustomers = (ids: string[]) =>
  unwrap<{ deactivated: number }>(apiClient.post('/customers/bulk-delete', { ids }));

export const uploadCustomerPhoto = (id: string, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return unwrap<Customer>(apiClient.patch(`/customers/${id}/photo`, form));
};

export interface BulkImportRow {
  name?: string;
  phone?: string;
  email?: string;
}

export interface BulkImportResult {
  created: number;
  failed: number;
  errors: { row: number; message: string }[];
}

export const bulkImportCustomers = (rows: BulkImportRow[]) =>
  unwrap<BulkImportResult>(apiClient.post('/customers/bulk-import', { rows }));

// ── Queued bulk upload ───────────────────────────────────────────────────────
// Unlike bulkImportCustomers (synchronous, one create per row, only viable for
// a few hundred rows), this hands the file to a BullMQ worker that upserts in
// batches of 1000 on (businessId, phone) and returns a job id to poll.

export interface BulkUploadQueued {
  jobId: string;
  queued: number;
}

/** Terminal states end polling; the rest mean the job is still in flight. */
export type BulkUploadState =
  | 'waiting'
  | 'active'
  | 'delayed'
  | 'prioritized'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'unknown';

export interface BulkUploadResult {
  event: string;
  total: number;
  created: number;
  updated: number;
  skipped: number;
  batches: number;
  durationMs: number;
  /** Row-level write errors from MongoDB, capped server-side at 20. */
  errors: string[];
}

export interface BulkUploadStatus {
  id: string;
  event: string;
  state: BulkUploadState;
  /** 0-100, only meaningful once the job is active. */
  progress: number;
  result: BulkUploadResult | null;
  failedReason?: string;
  processedOn?: number;
  finishedOn?: number;
}

/**
 * Uploads the raw spreadsheet plus a column mapping keyed by the sheet's own
 * headers — `{ "Customer Name": "name", "Mobile No": "phone" }`. That direction
 * matches the server's ExcelMapper, which iterates the mapping as
 * [excelColumn, targetField] and supports dot-notation targets.
 *
 * The server extracts the rows, deletes the temp file, and queues the mapped
 * data — so a 50k-row import travels as one file rather than a JSON body of the
 * same size.
 *
 * Upload can take a while on a slow link, so this overrides the client's default
 * 15s timeout; the response returns as soon as the rows are queued.
 */
export const bulkUploadCustomersFile = (
  file: File,
  mapping: Record<string, string>,
  onUploadProgress?: (percent: number) => void,
) => {
  const form = new FormData();
  form.append('file', file);
  form.append('mapping', JSON.stringify(mapping));

  return unwrap<BulkUploadQueued>(
    apiClient.post('/customers/bulk', form, {
      timeout: 120_000,
      onUploadProgress: (e) => {
        if (onUploadProgress && e.total) onUploadProgress(Math.round((e.loaded / e.total) * 100));
      },
    }),
  );
};

/** Server-owned template, so its columns can't drift from what the importer accepts. */
export const downloadCustomerBulkTemplate = async (format: 'excel' | 'csv' = 'excel') => {
  const res = await apiClient.get('/customers/bulk/template', { params: { format }, responseType: 'blob' });
  const url = URL.createObjectURL(res.data as Blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `customer-import-template.${format === 'csv' ? 'csv' : 'xlsx'}`;
  link.click();
  URL.revokeObjectURL(url);
};

export const getCustomerBulkUploadStatus = (jobId: string) =>
  unwrap<BulkUploadStatus>(apiClient.get(`/customers/uploads/status/${jobId}`));

export const cancelCustomerBulkUpload = (jobId: string) =>
  unwrap<{ jobId: string }>(apiClient.delete(`/customers/uploads/status/${jobId}`));

// FR-9.2: standalone medicine-category segmentation — distinct from the
// ad-hoc spend/order/tag filter used inline when composing a campaign
// (CampaignFormDrawer's segmentFilter).
export const getPurchasedCategories = () => unwrap<string[]>(apiClient.get('/customers/segments/medicine-categories'));

export interface MedicineCategorySegmentRow {
  customerId: string;
  name: string;
  phone: string;
  email?: string;
  loyaltyPoints: number;
  purchaseCount: number;
  totalQuantity: number;
  totalSpentOnCategory: number;
  lastPurchaseDate: string;
}

export const getMedicineCategorySegment = (category: string) =>
  unwrap<MedicineCategorySegmentRow[]>(apiClient.get('/customers/segments/by-medicine-category', { params: { category } }));

// FR-9.1: tiered loyalty program — thresholds/earn-rate + how many active
// customers currently sit in each tier.
export interface LoyaltyTierInfo {
  tier: string;
  label: string;
  minSpend: number;
  minOrders: number;
  rupeesPerPoint: number;
  customerCount: number;
}

export const getLoyaltyTiers = () => unwrap<LoyaltyTierInfo[]>(apiClient.get('/customers/loyalty-tiers'));
