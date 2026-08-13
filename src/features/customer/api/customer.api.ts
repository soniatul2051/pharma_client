import { apiClient, unwrap } from '@/shared/lib/apiClient';
import { makeQueuedIoApi } from '@/shared/lib/queuedIo';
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

/** Queued customer import + export, as the shared client. */
export const customerIo = makeQueuedIoApi('/customers', 'customer');
