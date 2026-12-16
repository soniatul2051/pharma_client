// Mirrors backend/src/constants/index.ts — keep these string values in sync
// with the backend enums, since the API validates/returns these exact strings.
// Plain `enum` isn't usable here (erasableSyntaxOnly in tsconfig.app.json
// forbids it, since real enums emit runtime code) — `as const` objects give
// the same `Role.OWNER` call-site ergonomics while staying type-erasable.

import type { Ref } from '@/shared/lib/refs';

export const Role = {
  OWNER: 'owner',
  ADMIN: 'admin',
  PHARMACIST: 'pharmacist',
  INVENTORY_MANAGER: 'inventory_manager',
  ACCOUNTANT: 'accountant',
  SUPER_ADMIN: 'super_admin',
  HR_MANAGER: 'hr_manager',
  MARKETING: 'marketing',
  FIELD_REP: 'field_rep',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const ROLE_LABELS: Record<Role, string> = {
  [Role.OWNER]: 'Owner',
  [Role.ADMIN]: 'Admin',
  [Role.PHARMACIST]: 'Pharmacist',
  [Role.INVENTORY_MANAGER]: 'Inventory Manager',
  [Role.ACCOUNTANT]: 'Accountant',
  [Role.SUPER_ADMIN]: 'Super Admin',
  [Role.HR_MANAGER]: 'HR Manager',
  [Role.MARKETING]: 'Marketing',
  [Role.FIELD_REP]: 'Field Rep',
};

// Optional add-on modules a business can toggle at signup/Settings — mirrors
// backend/src/constants/index.ts OptionalModule. Core modules (billing,
// inventory, customers, purchasing, compliance, reports) are never listed
// here since they're always on.
export const OptionalModule = {
  PRESCRIPTIONS: 'prescriptions',
  CRM: 'crm',
  INSURANCE: 'insurance',
  HR: 'hr',
  ASSETS_COLD_CHAIN: 'assetsColdChain',
  ONLINE_STORE_SFA: 'onlineStoreSfa',
  STOCK_TRANSFERS: 'stockTransfers',
  SCHEMES: 'schemes',
  WHOLESALE: 'wholesale',
  INTEGRATION_HUB: 'integrationHub',
} as const;
export type OptionalModule = (typeof OptionalModule)[keyof typeof OptionalModule];

export interface OptionalModuleMeta {
  key: OptionalModule;
  label: string;
  description: string;
}

export const OPTIONAL_MODULE_CATALOG: OptionalModuleMeta[] = [
  { key: OptionalModule.PRESCRIPTIONS, label: 'E-Prescription & Patient Safety', description: 'Doctor directory, prescription uploads, allergy/interaction checks at billing.' },
  { key: OptionalModule.CRM, label: 'CRM & Marketing', description: 'Loyalty points, campaigns, referrals, customer feedback.' },
  { key: OptionalModule.INSURANCE, label: 'Insurance & TPA Claims', description: 'Co-payment calculation and claim submission tracking.' },
  { key: OptionalModule.HR, label: 'HR & Payroll', description: 'Attendance, shifts, leave requests, payroll runs.' },
  { key: OptionalModule.ASSETS_COLD_CHAIN, label: 'Asset & Cold-Chain', description: 'Equipment register and temperature-sensor tracking for vaccines/insulin.' },
  { key: OptionalModule.ONLINE_STORE_SFA, label: 'Online Store & Field Sales', description: 'Customer online ordering and field-rep visit logging.' },
  { key: OptionalModule.STOCK_TRANSFERS, label: 'Inter-Branch Stock Transfers', description: 'Only relevant once you operate more than one branch.' },
  { key: OptionalModule.SCHEMES, label: 'Schemes & Offers', description: 'Buy-X-get-Y and quantity-slab promotional pricing, applied automatically at billing.' },
  { key: OptionalModule.WHOLESALE, label: 'Wholesale & Distribution', description: 'Distributor/B2B billing, bulk pricing tiers, credit limits, and salesman commission tracking.' },
  { key: OptionalModule.INTEGRATION_HUB, label: 'Third-Party ERP/CRM Sync', description: 'Sync data with Marg ERP 9+, Tally, Busy, Vyapar, or any other system via the Integration Hub.' },
];

export const ALL_OPTIONAL_MODULES: OptionalModule[] = OPTIONAL_MODULE_CATALOG.map((m) => m.key);

export interface Address {
  addressLine?: string;
  city?: string;
  state?: string;
  stateCode?: string;
  pinCode?: string;
  country?: string;
}

export interface BankDetails {
  bankName?: string;
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
  upiId?: string;
}

export interface BusinessDocuments {
  drugLicenseCopyUrl?: string;
  gstCertificateUrl?: string;
  pharmacistRegistrationUrl?: string;
  shopLicenseUrl?: string;
  qrCodeUrl?: string;
}

export const BankAccountType = { SAVINGS: 'SAVINGS', CURRENT: 'CURRENT' } as const;
export type BankAccountType = (typeof BankAccountType)[keyof typeof BankAccountType];

export const BankVerificationStatus = { UNVERIFIED: 'UNVERIFIED', PENDING: 'PENDING', VERIFIED: 'VERIFIED', FAILED: 'FAILED' } as const;
export type BankVerificationStatus = (typeof BankVerificationStatus)[keyof typeof BankVerificationStatus];

export const BankEntityModel = { BUSINESS: 'Business', SUPPLIER: 'Supplier', CUSTOMER: 'Customer' } as const;
export type BankEntityModel = (typeof BankEntityModel)[keyof typeof BankEntityModel];

export interface BankAccount {
  _id: string;
  accountHolderName?: string;
  accountNumber?: string; // masked by backend unless includeAccountNumber is requested
  bankName?: string;
  ifscCode?: string;
  accountType?: BankAccountType;
  upiId?: string;
  branchName?: string;
  branchCity?: string;
  verificationStatus: BankVerificationStatus;
  verifiedAt?: string;
  entityId: string;
  entityModel: BankEntityModel;
  isPrimary: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export const INVOICE_TEMPLATE_KEYS = ['classic-corporate', 'minimalist-modern', 'pharma-green', 'bold-gradient', 'thermal-80mm', 'thermal-58mm', 'elegant-letterhead', 'a4-wholesale', 'half-page-compact', 'wholesale-gst-slab', 'wholesale-slate-table', 'wholesale-ledger-classic', 'wholesale-teal-banner'] as const;
export type InvoiceTemplateKey = (typeof INVOICE_TEMPLATE_KEYS)[number];

export const LABEL_PAPER_SIZE_KEYS = ['a4', 'thermal-40mm', 'thermal-50mm', 'thermal-58mm', 'thermal-80mm', 'custom'] as const;
export type LabelPaperSizeKey = (typeof LABEL_PAPER_SIZE_KEYS)[number];

export interface Business {
  _id: string;
  businessName: string;
  gstin?: string;
  gstRegistrationExpiry?: string;
  drugLicenseNo?: string;
  drugLicenseExpiry?: string;
  address?: Address;
  phone?: string;
  email?: string;
  logoUrl?: string;
  signatureUrl?: string;
  bankDetails?: BankDetails;
  documents?: BusinessDocuments;
  invoiceTemplateKey?: InvoiceTemplateKey;
  labelPaperSize?: LabelPaperSizeKey;
  labelCustomWidthMm?: number;
  labelCustomHeightMm?: number;
  enabledModules: OptionalModule[];
  idleTimeoutMinutes?: number;
  isFranchise: boolean;
  isActive: boolean;
  // Subscription/billing state — owned by the separate admin service (see
  // features/plans). This app only ever reads these fields.
  isSubscribed?: boolean;
  subscription?: {
    planId?: string;
    status?: 'active' | 'expired' | 'cancelled' | 'pending';
    tillValid?: string;
    orderId?: string;
    paymentId?: string;
  };
  subscriptionHistory?: { planId?: string; startDate?: string; endDate?: string; status?: string }[];
  trial?: { isTrialUsed?: boolean; startDate?: string; endDate?: string };
  createdAt: string;
  updatedAt: string;
}

export const BranchType = {
  RETAIL: 'retail',
  WAREHOUSE: 'warehouse',
  FRANCHISE: 'franchise',
} as const;
export type BranchType = (typeof BranchType)[keyof typeof BranchType];

export interface Branch {
  _id: string;
  businessId: string;
  name: string;
  type: BranchType;
  gstin?: string;
  drugLicenseNo?: string;
  drugLicenseExpiry?: string;
  shopLicenseExpiry?: string;
  address?: Address;
  phone?: string;
  logoUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthenticatedUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  businessId: string;
  branchIds: string[];
  activeBranchId?: string;
  isActive: boolean;
  // Embedded on login/session-restore — see backend auth.middleware.ts.
  // Undefined/empty means no custom permissions configured for this user yet.
  permissions?: { resource: string; actions: string[] }[];
  permissionIsActive?: boolean;
}

export interface User extends AuthenticatedUser {
  profileImage?: string;
  twoFactorEnabled: boolean;
  lastLoginAt?: string;
  joiningDate?: string;
  salaryStructure?: { basic: number; hra: number; allowances: number; deductions: number };
  leaveBalance?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResult<T> {
  docs: T[];
  total: number;
  currentPage: number;
  pageLimit: number;
  totalPages: number;
}

// Business Settings: Tax Rate catalog — additive/reference-only, not wired
// into medicine.gstPercent or invoice calculation (see modules/tax on backend).
export const TaxClass = {
  GST: 'GST',
  IGST: 'IGST',
  VAT: 'VAT',
  CESS: 'CESS',
  CUSTOM: 'CUSTOM',
  EXEMPT: 'EXEMPT',
} as const;
export type TaxClass = (typeof TaxClass)[keyof typeof TaxClass];

export const TaxType = {
  INCLUSIVE: 'INCLUSIVE',
  EXCLUSIVE: 'EXCLUSIVE',
} as const;
export type TaxType = (typeof TaxType)[keyof typeof TaxType];

export const TaxApplicableTo = {
  ALL: 'ALL',
  SALE_INVOICE: 'SALE_INVOICE',
  PURCHASE_ORDER: 'PURCHASE_ORDER',
  INVENTORY: 'INVENTORY',
} as const;
export type TaxApplicableTo = (typeof TaxApplicableTo)[keyof typeof TaxApplicableTo];

export interface TaxComponent {
  name: string;
  rate: number;
}

export interface TaxRate {
  _id: string;
  businessId: string;
  name: string;
  code: string;
  description?: string;
  taxClass: TaxClass;
  taxType: TaxType;
  rate: number;
  components: TaxComponent[];
  hsnCode?: string;
  sacCode?: string;
  isDefault: boolean;
  isActive: boolean;
  appliesTo: TaxApplicableTo[];
  createdAt: string;
  updatedAt: string;
}

// Business Settings: Terms & Conditions library.
export const TermsType = {
  GENERAL: 'GENERAL',
  SALE: 'SALE',
  QUOTATION: 'QUOTATION',
  CUSTOM: 'CUSTOM',
} as const;
export type TermsType = (typeof TermsType)[keyof typeof TermsType];

export interface Terms {
  _id: string;
  businessId: string;
  title: string;
  type: TermsType;
  content: string;
  version: number;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Drug schedule classification — Drugs & Cosmetics Rules (India), FR-2.4.
export const ScheduleType = {
  OTC: 'OTC',
  H: 'H',
  H1: 'H1',
  X: 'X',
  NARCOTIC: 'NARCOTIC',
} as const;
export type ScheduleType = (typeof ScheduleType)[keyof typeof ScheduleType];

export const SCHEDULE_LABELS: Record<ScheduleType, string> = {
  [ScheduleType.OTC]: 'OTC',
  [ScheduleType.H]: 'Schedule H',
  [ScheduleType.H1]: 'Schedule H1',
  [ScheduleType.X]: 'Schedule X',
  [ScheduleType.NARCOTIC]: 'Narcotic',
};

export interface Medicine {
  _id: string;
  businessId: string;
  medicineId?: string;
  name: string;
  genericName?: string;
  manufacturer?: string;
  category?: string;
  unit: string;
  unitConversions?: { unit: string; factorToBase: number }[];
  hsnCode?: string;
  gstPercent: number;
  scheduleType: ScheduleType;
  isColdChain: boolean;
  coldChainMinTemp?: number;
  coldChainMaxTemp?: number;
  lowStockThreshold: number;
  maxStockLevel?: number;
  expiryAlertDays: number;
  rackLocation?: string;
  barcode?: string;
  wholesalePrice?: number;
  wholesaleMinQty?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Batch {
  _id: string;
  businessId: string;
  medicineId: string;
  branchId: string;
  batchNo: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  supplierId?: Ref<{ name: string; supplierId?: string }>;
  // Free/Bonus/Scheme units from the most recent receipt, exactly as
  // printed on the supplier bill (e.g. "11+1") — reference only.
  freeQuantity?: string | null;
  rackLocation?: string;
  isTemperatureExcursion: boolean;
  isRecalled?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Mirrors backend StockAdjustmentType exactly (medical/backend/src/modules/medicine/stockAdjustment.model.ts) —
// this is the full set of ledger movement types. Only a subset (MANUAL_STOCK_ADJUSTMENT_TYPES below)
// is ever chosen by a user; the rest are written automatically by sales/purchases/transfers.
export const StockAdjustmentType = {
  OPENING_STOCK: 'opening_stock',
  DAMAGE: 'damage',
  BREAKAGE: 'breakage',
  EXPIRY_WRITE_OFF: 'expiry_write_off',
  THEFT: 'theft',
  RECOUNT: 'recount',
  SALE_DEDUCTION: 'sale_deduction',
  SALE_RETURN: 'sale_return',
  PURCHASE_RECEIPT: 'purchase_receipt',
  PURCHASE_RETURN: 'purchase_return',
  EXPIRED_SALE_OVERRIDE: 'expired_sale_override',
  STOCK_TRANSFER_OUT: 'stock_transfer_out',
  STOCK_TRANSFER_IN: 'stock_transfer_in',
} as const;
export type StockAdjustmentType = (typeof StockAdjustmentType)[keyof typeof StockAdjustmentType];

// The only types a user picks manually from the "Adjust Stock" modal — every other
// type is written automatically by the sale/purchase/transfer flows themselves.
export const MANUAL_STOCK_ADJUSTMENT_TYPES: StockAdjustmentType[] = [
  StockAdjustmentType.DAMAGE,
  StockAdjustmentType.BREAKAGE,
  StockAdjustmentType.EXPIRY_WRITE_OFF,
  StockAdjustmentType.THEFT,
  StockAdjustmentType.RECOUNT,
];

export interface StockLedgerEntry {
  _id: string;
  date: string;
  type: StockAdjustmentType;
  direction: 'IN' | 'OUT';
  medicine: { _id: string; name: string; genericName?: string; unit: string };
  batch: { _id: string; batchNo: string };
  branch: { _id: string; name: string };
  supplier?: { _id: string; name: string; supplierId?: string };
  quantity: number;
  // Optional: ledger rows written before balance/cost tracking was added
  // (medical/backend stockAdjustment.model.ts) don't have these set.
  balanceBefore?: number;
  balanceAfter?: number;
  unitCost?: number;
  totalCost?: number;
  reason: string;
  referenceModel?: string;
  referenceId?: string;
  performedBy?: { _id: string; name: string };
}

// GET /medicines/:id/suppliers — who has supplied this medicine, and at what price.
export interface MedicineSupplierRow {
  supplierId: string;
  supplierName: string;
  supplierCode?: string;
  totalQuantity: number;
  totalAmount: number;
  purchaseCount: number;
  lastPrice: number;
  lastPurchaseDate: string;
  lowestPrice: number;
  highestPrice: number;
}

// GET /suppliers/:id/medicines — the reverse pivot: what this supplier has supplied, and at what price.
export interface SupplierMedicineRow {
  medicineId: string;
  medicineName: string;
  unit: string;
  totalQuantity: number;
  totalAmount: number;
  purchaseCount: number;
  lastPrice: number;
  lastPurchaseDate: string;
  lowestPrice: number;
  highestPrice: number;
}

export interface ExpiringBatch extends Omit<Batch, 'medicineId' | 'branchId'> {
  medicineId: { _id: string; name: string; genericName?: string; expiryAlertDays: number };
  branchId: { _id: string; name: string };
}

export interface ExcursionBatch extends Omit<Batch, 'medicineId' | 'branchId'> {
  medicineId: { _id: string; name: string };
  branchId: { _id: string; name: string };
}

export interface LowStockItem {
  medicine: { _id: string; name: string; genericName?: string; lowStockThreshold: number; unit: string };
  branchId: string;
  totalQuantity: number;
}

export interface OverstockItem {
  medicine: { _id: string; name: string; genericName?: string; maxStockLevel: number; unit: string };
  branchId: string;
  totalQuantity: number;
}

export interface InsurancePolicy {
  policyNo?: string;
  insurerName?: string;
  tpaName?: string;
  coveragePercent?: number;
}

export const CustomerGender = { MALE: 'male', FEMALE: 'female', OTHER: 'other' } as const;
export type CustomerGender = (typeof CustomerGender)[keyof typeof CustomerGender];

export const CustomerSource = {
  WALK_IN: 'walk_in',
  REFERRAL: 'referral',
  ONLINE: 'online',
  CAMPAIGN: 'campaign',
  DOCTOR_REFERRAL: 'doctor_referral',
  OTHER: 'other',
} as const;
export type CustomerSource = (typeof CustomerSource)[keyof typeof CustomerSource];

export const CUSTOMER_SOURCE_LABELS: Record<CustomerSource, string> = {
  [CustomerSource.WALK_IN]: 'Walk-in',
  [CustomerSource.REFERRAL]: 'Referral',
  [CustomerSource.ONLINE]: 'Online',
  [CustomerSource.CAMPAIGN]: 'Campaign',
  [CustomerSource.DOCTOR_REFERRAL]: 'Doctor Referral',
  [CustomerSource.OTHER]: 'Other',
};

export interface CustomerDocuments {
  gstNumber?: string;
  panNumber?: string;
  aadhaarNumber?: string;
}

export interface CommunicationPreferences {
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
}

export interface CustomerType {
  _id: string;
  businessId: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  _id: string;
  businessId: string;
  customerId?: string;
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
  customerTypeId?: Ref<{ name: string }>;
  source?: CustomerSource;
  documents?: CustomerDocuments;
  communicationPreferences: CommunicationPreferences;
  notes?: string;
  profileImageUrl?: string;
  loyaltyPoints: number;
  outstandingDue: number;
  totalOrders: number;
  totalSpent: number;
  tags: string[];
  isWholesale: boolean;
  creditLimit?: number;
  referredBy?: string;
  insurancePolicy?: InsurancePolicy;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // FR-9.1: only present on the single-customer detail fetch (GET /customers/:id) —
  // computed from totalSpent/totalOrders against the tier ladder, never stored.
  loyaltyTier?: 'bronze' | 'silver' | 'gold' | 'platinum';
}

export interface PaymentAllocation {
  invoiceId: string;
  amount: number;
}

export interface CustomerPayment {
  _id: string;
  businessId: string;
  customerId: string;
  amount: number;
  mode: PaymentMode;
  note?: string;
  allocations: PaymentAllocation[];
  createdBy: string;
  createdAt: string;
}

export const PaymentMode = {
  CASH: 'cash',
  UPI: 'upi',
  CARD: 'card',
  CREDIT: 'credit',
  WALLET: 'wallet',
} as const;
export type PaymentMode = (typeof PaymentMode)[keyof typeof PaymentMode];

export const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  [PaymentMode.CASH]: 'Cash',
  [PaymentMode.UPI]: 'UPI',
  [PaymentMode.CARD]: 'Card',
  [PaymentMode.CREDIT]: 'Credit',
  [PaymentMode.WALLET]: 'Wallet',
};

export const InvoiceStatus = {
  DRAFT: 'draft',
  PAID: 'paid',
  PARTIAL: 'partial',
  UNPAID: 'unpaid',
  CANCELLED: 'cancelled',
} as const;
export type InvoiceStatus = (typeof InvoiceStatus)[keyof typeof InvoiceStatus];

export interface DraftInvoiceItem {
  medicineId: string;
  quantity: number;
  discountPct?: number;
  prescriptionNo?: string;
  doctorName?: string;
  buyerIdProof?: string;
}

export interface PaymentSplit {
  mode: PaymentMode;
  amount: number;
}

export interface InvoiceItem {
  medicineId: string;
  medicineName: string;
  batchId: string;
  batchNo: string;
  expiryDate?: string;
  hsnCode?: string;
  quantity: number;
  rate: number;
  costPrice: number;
  discountPct: number;
  schemeName?: string;
  gstPercent: number;
  taxableValue: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  lineTotal: number;
}

export const SchemeType = {
  BUY_X_GET_Y: 'buy_x_get_y',
  SLAB_DISCOUNT: 'slab_discount',
} as const;
export type SchemeType = (typeof SchemeType)[keyof typeof SchemeType];

export interface SchemeSlab {
  minQty: number;
  discountPct: number;
}

export interface Scheme {
  _id: string;
  businessId: string;
  name: string;
  type: SchemeType;
  medicineId?: Ref<{ name: string }>;
  category?: string;
  buyQty?: number;
  freeQty?: number;
  slabs: SchemeSlab[];
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Invoice {
  _id: string;
  businessId: string;
  branchId: string;
  invNo?: string;
  // Populated with { name, phone, email, customerId } by both findMany and
  // findById on the backend (invoice.repo.ts) — never just a bare ObjectId
  // string in practice, but typed as a Ref since that's the codebase-wide
  // convention for fields the API sometimes returns unpopulated.
  customerId?: Ref<{ name: string; phone: string; email?: string; customerId?: string }>;
  items: InvoiceItem[];
  draftItems?: DraftInvoiceItem[]; // only populated while status === 'draft'
  estimatedTotal?: number;
  subtotal: number;
  discountAmount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  roundOff?: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentSplits: PaymentSplit[];
  loyaltyPointsRedeemed: number;
  loyaltyDiscount: number;
  loyaltyPointsEarned: number;
  isInterState: boolean;
  status: InvoiceStatus;
  prescriptionRef?: string;
  notes?: string;
  irn?: string;
  qrCode?: string;
  isWholesale: boolean;
  salesmanId?: Ref<{ userId: Ref<{ name: string }> }>;
  commissionAmount?: number;
  creditLimitOverrideReason?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Salesman {
  _id: string;
  businessId: string;
  userId: Ref<{ name: string; email?: string; phone?: string }>;
  commissionRulePct: number;
  assignedRoute?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommissionReportRow {
  salesmanId: string;
  name: string;
  invoiceCount: number;
  totalSales: number;
  totalCommission: number;
}

export interface SalesReturnItem {
  medicineId: string;
  batchId: string;
  quantity: number;
  refundAmount: number;
}

export interface SalesReturn {
  _id: string;
  businessId: string;
  branchId: string;
  invoiceId: string;
  customerId?: string;
  items: SalesReturnItem[];
  totalRefund: number;
  appliedToDue: number;
  cashRefund: number;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export const StockTransferStatus = {
  REQUESTED: 'requested',
  APPROVED: 'approved',
  DISPATCHED: 'dispatched',
  RECEIVED: 'received',
  REJECTED: 'rejected',
} as const;
export type StockTransferStatus = (typeof StockTransferStatus)[keyof typeof StockTransferStatus];

export interface StockTransferItem {
  medicineId: string;
  batchId: string;
  quantity: number;
}

export interface StockTransfer {
  _id: string;
  businessId: string;
  transferNo?: string;
  fromBranchId: string;
  toBranchId: string;
  items: StockTransferItem[];
  status: StockTransferStatus;
  notes?: string;
  requestedBy: string;
  approvedBy?: string;
  dispatchedAt?: string;
  receivedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const ExpenseCategory = {
  RENT: 'rent',
  SALARIES: 'salaries',
  UTILITIES: 'utilities',
  MAINTENANCE: 'maintenance',
  MARKETING: 'marketing',
  TRANSPORT: 'transport',
  MISC: 'misc',
} as const;
export type ExpenseCategory = (typeof ExpenseCategory)[keyof typeof ExpenseCategory];

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  [ExpenseCategory.RENT]: 'Rent',
  [ExpenseCategory.SALARIES]: 'Salaries',
  [ExpenseCategory.UTILITIES]: 'Utilities',
  [ExpenseCategory.MAINTENANCE]: 'Maintenance',
  [ExpenseCategory.MARKETING]: 'Marketing',
  [ExpenseCategory.TRANSPORT]: 'Transport',
  [ExpenseCategory.MISC]: 'Miscellaneous',
};

export interface Expense {
  _id: string;
  businessId: string;
  branchId: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string;
  createdBy: string;
  createdAt: string;
}

export const NotificationChannel = {
  SMS: 'sms',
  WHATSAPP: 'whatsapp',
  EMAIL: 'email',
} as const;
export type NotificationChannel = (typeof NotificationChannel)[keyof typeof NotificationChannel];

export const CampaignStatus = {
  DRAFT: 'draft',
  SENT: 'sent',
  FAILED: 'failed',
} as const;
export type CampaignStatus = (typeof CampaignStatus)[keyof typeof CampaignStatus];

export interface CampaignSegmentFilter {
  minSpend?: number;
  minOrders?: number;
  tag?: string;
}

export interface Campaign {
  _id: string;
  businessId: string;
  name: string;
  channel: NotificationChannel;
  message: string;
  segmentFilter: CampaignSegmentFilter;
  status: CampaignStatus;
  deliveryStats: { sent: number; failed: number; total: number };
  sentAt?: string;
  createdBy: string;
  createdAt: string;
}

export interface Feedback {
  _id: string;
  businessId: string;
  customerId: string | { _id: string; name: string; phone: string };
  invoiceId?: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export const ClaimStatus = {
  SUBMITTED: 'submitted',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  PAID: 'paid',
} as const;
export type ClaimStatus = (typeof ClaimStatus)[keyof typeof ClaimStatus];

export interface InsuranceClaim {
  _id: string;
  businessId: string;
  customerId: string | { _id: string; name: string; phone: string };
  invoiceId: string;
  policyNo: string;
  tpaName?: string;
  insurerName?: string;
  billAmount: number;
  copayAmount: number;
  claimAmount: number;
  status: ClaimStatus;
  statusNote?: string;
  submittedAt: string;
  resolvedAt?: string;
  createdBy: string;
}

export const AttendanceSource = {
  MANUAL: 'manual',
  BIOMETRIC: 'biometric',
  POS: 'pos',
} as const;
export type AttendanceSource = (typeof AttendanceSource)[keyof typeof AttendanceSource];

export interface Attendance {
  _id: string;
  businessId: string;
  branchId: string;
  employeeId: string | { _id: string; name: string; role: string };
  date: string;
  checkIn?: string;
  checkOut?: string;
  source: AttendanceSource;
  createdAt: string;
}

export interface Shift {
  _id: string;
  businessId: string;
  employeeId: string;
  branchId: string;
  date: string;
  startTime: string;
  endTime: string;
}

export const LeaveStatus = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const;
export type LeaveStatus = (typeof LeaveStatus)[keyof typeof LeaveStatus];

export interface LeaveRequest {
  _id: string;
  businessId: string;
  employeeId: string | { _id: string; name: string; role: string };
  fromDate: string;
  toDate: string;
  days: number;
  reason?: string;
  status: LeaveStatus;
  approvedBy?: string;
  createdAt: string;
}

export interface PayrollRun {
  _id: string;
  businessId: string;
  employeeId: string | { _id: string; name: string; role: string };
  month: string;
  basic: number;
  hra: number;
  allowances: number;
  deductions: number;
  leaveDeduction: number;
  commissionEarned: number;
  grossPay: number;
  netPay: number;
  generatedAt: string;
}

export interface Asset {
  _id: string;
  businessId: string;
  branchId: string;
  name: string;
  type: string;
  purchaseDate?: string;
  warrantyExpiry?: string;
  maintenanceSchedule?: string;
  nextMaintenanceDate?: string;
  isColdChainUnit: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ColdChainLog {
  _id: string;
  businessId: string;
  assetId?: string;
  batchId: string;
  medicineId: string | { _id: string; name: string };
  temperature: number;
  withinRange: boolean;
  timestamp: string;
}

export const OnlineOrderStatus = {
  PLACED: 'placed',
  PACKED: 'packed',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
} as const;
export type OnlineOrderStatus = (typeof OnlineOrderStatus)[keyof typeof OnlineOrderStatus];

export const OnlineOrderSource = {
  ONLINE_STORE: 'online_store',
  SFA: 'sfa',
} as const;
export type OnlineOrderSource = (typeof OnlineOrderSource)[keyof typeof OnlineOrderSource];

export interface OnlineOrderItem {
  medicineId: string;
  quantity: number;
}

export interface OnlineOrder {
  _id: string;
  businessId: string;
  branchId: string;
  customerId: string | { _id: string; name: string; phone: string };
  items: OnlineOrderItem[];
  prescriptionFileUrl?: string;
  deliveryAddress?: string;
  deliveryPartnerId?: string | { _id: string; name: string; phone: string };
  source: OnlineOrderSource;
  capturedBy?: string;
  status: OnlineOrderStatus;
  fulfilledInvoiceId?: string;
  createdAt: string;
  updatedAt: string;
}

export const VisitType = {
  DOCTOR: 'doctor',
  RETAILER: 'retailer',
} as const;
export type VisitType = (typeof VisitType)[keyof typeof VisitType];

export interface SfaVisit {
  _id: string;
  businessId: string;
  fieldRepId: string | { _id: string; name: string };
  visitType: VisitType;
  contactName: string;
  doctorId?: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
  visitedAt: string;
}

export const TicketCategory = {
  TECHNICAL: 'technical',
  DATA_CORRECTION: 'data_correction',
  BILLING: 'billing',
  OTHER: 'other',
} as const;
export type TicketCategory = (typeof TicketCategory)[keyof typeof TicketCategory];

export const TicketStatus = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
} as const;
export type TicketStatus = (typeof TicketStatus)[keyof typeof TicketStatus];

export interface SupportTicket {
  _id: string;
  businessId: string;
  raisedBy: string | { _id: string; name: string; role: string };
  category: TicketCategory;
  description: string;
  status: TicketStatus;
  assignedTo?: string | { _id: string; name: string; role: string };
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SystemConfig {
  businessId: string;
  gstRateOptions: number[];
  enabledScheduleTypes: ScheduleType[];
  defaultLowStockThreshold: number;
  defaultExpiryAlertDays: number;
  notificationTemplates: NotificationTemplates;
  backupRetentionDays: number;
  updatedAt: string;
}

export interface NotificationTemplates {
  lowStock?: string;
  expiry?: string;
  paymentReminder?: string;
  birthdayGreeting?: string;
}

export interface Doctor {
  _id: string;
  businessId: string;
  name: string;
  registrationNo?: string;
  specialty?: string;
  hospitalAffiliation?: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Prescription {
  _id: string;
  businessId: string;
  customerId: string | { _id: string; name: string; phone: string };
  doctorId?: string | { _id: string; name: string; specialty?: string };
  fileUrl: string;
  linkedInvoiceId?: string | { _id: string; invNo: string; grandTotal: number };
  refillDueDate?: string;
  notes?: string;
  createdAt: string;
}

export interface PatientHistory {
  customerId: string;
  knownAllergies: string[];
  chronicConditions: string[];
  currentMedications: string[];
}

export interface InteractionFlag {
  medicineId: string;
  medicineName: string;
  reasons: string[];
}

// Mirrors backend SupplierType/SupplierStatus (medical/backend/.../supplier.model.ts) exactly.
export const SupplierType = {
  MANUFACTURER: 'manufacturer',
  WHOLESALER: 'wholesaler',
  DISTRIBUTOR: 'distributor',
  STOCKIST: 'stockist',
  IMPORTER: 'importer',
} as const;
export type SupplierType = (typeof SupplierType)[keyof typeof SupplierType];

export const SUPPLIER_TYPE_LABELS: Record<SupplierType, string> = {
  [SupplierType.MANUFACTURER]: 'Manufacturer',
  [SupplierType.WHOLESALER]: 'Wholesaler',
  [SupplierType.DISTRIBUTOR]: 'Distributor',
  [SupplierType.STOCKIST]: 'Stockist',
  [SupplierType.IMPORTER]: 'Importer',
};

export const SupplierStatus = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  BLACKLISTED: 'blacklisted',
  PENDING_VERIFICATION: 'pending_verification',
} as const;
export type SupplierStatus = (typeof SupplierStatus)[keyof typeof SupplierStatus];

export const SUPPLIER_STATUS_LABELS: Record<SupplierStatus, string> = {
  [SupplierStatus.ACTIVE]: 'Active',
  [SupplierStatus.INACTIVE]: 'Inactive',
  [SupplierStatus.BLACKLISTED]: 'Blacklisted',
  [SupplierStatus.PENDING_VERIFICATION]: 'Pending Verification',
};

export interface SupplierContactPerson {
  name: string;
  designation?: string;
  phone?: string;
  email?: string;
}

export interface Supplier {
  _id: string;
  businessId: string;
  supplierId?: string;
  name: string;
  brandName?: string;
  supplierType?: SupplierType;
  phone?: string;
  alternateNumber?: string;
  email?: string;
  website?: string;
  gstin?: string;
  panNumber?: string;
  address?: { addressLine?: string; city?: string; state?: string; pinCode?: string };
  contactPersons?: SupplierContactPerson[];
  paymentTermsDays: number;
  ratingScore: number;
  payableBalance: number;
  status: SupplierStatus;
  notes?: string;
  tags?: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // Only present on the single-supplier detail fetch (GET /suppliers/:id) —
  // computed from the goods-received audit trail, not stored on the document.
  stats?: { totalPurchaseAmount: number; totalOrders: number };
}

export interface SupplierPayment {
  _id: string;
  businessId: string;
  supplierId: string;
  amount: number;
  method: string;
  reference?: string;
  note?: string;
  createdBy?: { _id: string; name: string };
  createdAt: string;
}

export const PurchaseOrderStatus = {
  DRAFT: 'draft',
  ORDERED: 'ordered',
  PARTIALLY_RECEIVED: 'partially_received',
  RECEIVED: 'received',
  CANCELLED: 'cancelled',
} as const;
export type PurchaseOrderStatus = (typeof PurchaseOrderStatus)[keyof typeof PurchaseOrderStatus];

export interface PurchaseOrderItem {
  medicineId: string | { _id: string; name: string; unit: string };
  quantity: number;
  rate: number;
  receivedQuantity: number;
}

export interface PurchaseOrder {
  _id: string;
  businessId: string;
  branchId: string;
  supplierId: string | { _id: string; name: string; supplierId?: string };
  poNumber?: string;
  items: PurchaseOrderItem[];
  status: PurchaseOrderStatus;
  orderDate: string;
  expectedDate?: string;
  notes?: string;
  totalAmount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// FR-6.2: RFQ workflow — request-for-quotation against multiple suppliers,
// compare responses side-by-side, convert the winner straight to a PO.
export const RfqStatus = {
  DRAFT: 'draft',
  SENT: 'sent',
  CLOSED: 'closed',
  CONVERTED: 'converted',
} as const;
export type RfqStatus = (typeof RfqStatus)[keyof typeof RfqStatus];

export const RFQ_STATUS_LABELS: Record<RfqStatus, string> = {
  [RfqStatus.DRAFT]: 'Draft',
  [RfqStatus.SENT]: 'Sent',
  [RfqStatus.CLOSED]: 'Closed',
  [RfqStatus.CONVERTED]: 'Converted',
};

export interface RfqItem {
  medicineId: Ref<{ name: string; unit: string }>;
  quantity: number;
}

export interface RfqResponseItem {
  medicineId: Ref<{ name: string; unit: string }>;
  rate: number;
  availableQuantity: number;
}

export interface RfqSupplierResponse {
  supplierId: Ref<{ name: string; supplierId?: string }>;
  items: RfqResponseItem[];
  notes?: string;
  respondedAt: string;
}

export interface Rfq {
  _id: string;
  businessId: string;
  branchId: string;
  rfqNumber?: string;
  items: RfqItem[];
  supplierIds: Ref<{ name: string; supplierId?: string }>[];
  responses: RfqSupplierResponse[];
  status: RfqStatus;
  expectedDate?: string;
  notes?: string;
  convertedPOId?: string;
  winningSupplierId?: string | { _id: string; name: string; supplierId?: string };
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export const StockEntryType = {
  PURCHASE: 'purchase',
  PURCHASE_RETURN: 'purchase_return',
} as const;
export type StockEntryType = (typeof StockEntryType)[keyof typeof StockEntryType];

export interface StockEntry {
  _id: string;
  businessId: string;
  branchId: string;
  supplierId: string | { _id: string; name: string; supplierId?: string };
  purchaseOrderId?: string;
  medicineId: string | { _id: string; name: string; unit: string };
  batchId: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  purchasePrice: number;
  type: StockEntryType;
  reason?: string;
  createdBy: string;
  createdAt: string;
}

export interface BillLineCandidate {
  _id: string;
  name: string;
  genericName?: string;
  unit: string;
}

export interface ExtractedBillLine {
  productName: string;
  batchNo: string | null;
  expiryDate: string | null;
  hsn: string | null;
  packSize: string | null;
  quantity: number | null;
  freeQuantity: string | null; // Free/Bonus/Scheme column exactly as printed (e.g. "11+1") — shown as-is
  mrp: number | null;
  rate: number | null;
  discountPercent: number | null;
  purchasePrice: number | null;
  sgstPercent: number | null;
  cgstPercent: number | null;
  gstPercent: number | null;
  amount: number | null;
  candidates: BillLineCandidate[];
}

export interface ExtractedBill {
  supplierNameGuess: string | null;
  invoiceNumberGuess: string | null;
  invoiceDateGuess: string | null;
  invoiceDiscount: number | null;
  lines: ExtractedBillLine[];
}

export interface LedgerEntry {
  type: 'invoice' | 'payment';
  date: string;
  reference: string;
  amount: number;
  status?: string;
  balance: number;
}

// ── Integration Hub (SRS §3.21) ─────────────────────────────────────────────

export const SyncSystemType = {
  MARG: 'marg',
  MARGBOOKS: 'margbooks',
  TALLY: 'tally',
  BUSY: 'busy',
  VYAPAR: 'vyapar',
  OTHER: 'other',
} as const;
export type SyncSystemType = (typeof SyncSystemType)[keyof typeof SyncSystemType];

export const SyncConnectorType = {
  API_NATIVE: 'api',
  LOCAL_AGENT: 'localAgent',
  FILE_DROP: 'fileDrop',
} as const;
export type SyncConnectorType = (typeof SyncConnectorType)[keyof typeof SyncConnectorType];

export const SyncConnectionStatus = {
  PENDING: 'pending',
  ACTIVE: 'active',
  ERROR: 'error',
  DISABLED: 'disabled',
} as const;
export type SyncConnectionStatus = (typeof SyncConnectionStatus)[keyof typeof SyncConnectionStatus];

export const SyncDirection = {
  INBOUND: 'inbound',
  OUTBOUND: 'outbound',
  TWO_WAY: 'twoWay',
} as const;
export type SyncDirection = (typeof SyncDirection)[keyof typeof SyncDirection];

export const SyncOwner = {
  EXTERNAL: 'external',
  PHARMACORE: 'pharmacore',
} as const;
export type SyncOwner = (typeof SyncOwner)[keyof typeof SyncOwner];

export type CdmEntityType = 'item' | 'stockLevel' | 'customer' | 'invoice' | 'payment' | 'supplier' | 'purchaseOrder';

// FR-21.5: what a connector type can actually do — read/write direction,
// which CDM entities it moves, and how often (real-time push vs. polling vs.
// one-off batch import).
export interface ConnectorCapabilities {
  supportedEntities: CdmEntityType[];
  readWrite: 'read-only' | 'read-write';
  cadence: 'real-time' | 'polling' | 'batch';
}

export interface ConnectorCapabilityEntry {
  connectorType: SyncConnectorType;
  implemented: boolean;
  capabilities: ConnectorCapabilities | null;
}

export interface SyncConnection {
  _id: string;
  businessId: string;
  name: string;
  systemType: SyncSystemType;
  connectorType: SyncConnectorType;
  status: SyncConnectionStatus;
  pairingCode?: string;
  lastSyncedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyncPolicy {
  _id: string;
  connectionId: string;
  entityType: CdmEntityType;
  direction: SyncDirection;
  ownerSystem: SyncOwner;
  autoResolve: boolean;
}

export interface ConnectionStatus {
  status: SyncConnectionStatus;
  lastSyncedAt?: string;
  recordCount: number;
  errorCount: number;
  pendingConflicts: number;
}

export interface SyncLogEntry {
  _id: string;
  connectionId: string;
  entityType: CdmEntityType;
  externalId: string;
  action: 'create' | 'update' | 'skip' | 'conflict' | 'error';
  outcome: string;
  timestamp: string;
}

export interface SyncConflictEntry {
  _id: string;
  businessId: string;
  connectionId: string;
  entityType: CdmEntityType;
  externalId: string;
  internalId?: string;
  externalValue: Record<string, unknown>;
  internalValue?: Record<string, unknown>;
  detectedAt: string;
  status: 'pending' | 'resolved';
  resolution?: 'kept_external' | 'kept_internal' | 'custom';
}

export interface FileImportSummary {
  total: number;
  created: number;
  updated: number;
  skipped: number;
  conflicts: number;
}
