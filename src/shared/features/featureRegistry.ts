import { OptionalModule } from '@/shared/types';

export type FeatureCategory =
  | 'Core System'
  | 'Sales & Billing'
  | 'Medicine & Inventory'
  | 'Purchase & Supplier Management'
  | 'Customer & CRM'
  | 'Accounting & Finance'
  | 'HR & Field Sales'
  | 'AI Features'
  | 'Additional Modules';

export type PlanRequirement = 'free' | 'trial_or_paid' | 'paid';

export type FeatureKey =
  | 'dashboard'
  | 'authentication'
  | 'business_settings'
  | 'user_management'
  | 'role_permissions'
  | 'subscription_management'
  | 'feature_management'
  | 'branch_management'
  | 'retail_billing'
  | 'wholesale_billing'
  | 'invoice_management'
  | 'digital_invoice_sharing'
  | 'promotional_schemes'
  | 'salesman_management'
  | 'cash_register'
  | 'offline_billing'
  | 'central_medicine_db'
  | 'medicine_management'
  | 'inventory_management'
  | 'stock_transfers'
  | 'stock_audit'
  | 'medicine_recall'
  | 'expiry_returns'
  | 'barcode_qr_labels'
  | 'assets_cold_chain'
  | 'supplier_management'
  | 'purchase_orders'
  | 'rfq_management'
  | 'supplier_portal'
  | 'auto_reordering'
  | 'bill_import_extraction'
  | 'customer_management'
  | 'doctors_prescriptions'
  | 'insurance_claims'
  | 'crm_marketing'
  | 'online_store'
  | 'expenses'
  | 'accounting_ui'
  | 'hr_payroll'
  | 'sfa_field_sales'
  | 'ai_business_assistant'
  | 'ai_purchase_assistant'
  | 'ai_expiry_risk'
  | 'ai_demand_forecast'
  | 'ai_nl_reports'
  | 'ai_bill_import'
  | 'integration_hub'
  | 'notifications'
  | 'compliance_management'
  | 'system_admin'
  | 'support_tickets';

export interface FeatureDefinition {
  key: FeatureKey;
  name: string;
  description: string;
  category: FeatureCategory;
  icon: string;
  defaultEnabled: boolean;
  mandatory: boolean;
  parentFeature?: FeatureKey;
  dependencies: FeatureKey[];
  requiredPlan: PlanRequirement;
  requiredPlanLabel?: string;
  requiredPermissions: string[];
  routes: string[];
  navKeys: string[];
  legacyOptionalModule?: OptionalModule;
}

export type PresetKey =
  | 'basic_medical_store'
  | 'retail_pharmacy'
  | 'wholesale_distributor'
  | 'pharmacy_chain'
  | 'pharma_enterprise'
  | 'custom';

export interface WorkspacePreset {
  key: PresetKey;
  name: string;
  description: string;
  features: FeatureKey[];
}

export const FEATURE_CATEGORIES: FeatureCategory[] = [
  'Core System',
  'Sales & Billing',
  'Medicine & Inventory',
  'Purchase & Supplier Management',
  'Customer & CRM',
  'Accounting & Finance',
  'HR & Field Sales',
  'AI Features',
  'Additional Modules',
];

export const FEATURE_REGISTRY: FeatureDefinition[] = [
  // Core System
  { key: 'dashboard', name: 'Dashboard', description: 'Real-time pharmacy KPIs, quick actions, and daily operational overview.', category: 'Core System', icon: 'LayoutDashboard', defaultEnabled: true, mandatory: true, dependencies: [], requiredPlan: 'free', requiredPermissions: [], routes: ['/'], navKeys: ['dashboard'] },
  { key: 'authentication', name: 'Authentication', description: 'User sign-in, password reset, session refresh, and idle timeout protection.', category: 'Core System', icon: 'Lock', defaultEnabled: true, mandatory: true, dependencies: [], requiredPlan: 'free', requiredPermissions: [], routes: ['/login', '/register', '/forgot', '/reset'], navKeys: [] },
  { key: 'business_settings', name: 'Business Settings', description: 'Company profile, bank details, tax rates, terms, and invoice print templates.', category: 'Core System', icon: 'Settings', defaultEnabled: true, mandatory: true, dependencies: [], requiredPlan: 'free', requiredPermissions: [], routes: ['/settings', '/onboarding'], navKeys: ['settings', 'onboarding'] },
  { key: 'user_management', name: 'User Management', description: 'Staff accounts, branch assignments, and role-based access control.', category: 'Core System', icon: 'UserCog', defaultEnabled: true, mandatory: true, dependencies: [], requiredPlan: 'free', requiredPermissions: ['user_management'], routes: ['/users'], navKeys: ['users'] },
  { key: 'role_permissions', name: 'Role & Permission Management', description: 'Granular per-resource read/create/update/delete overrides for staff.', category: 'Core System', icon: 'Shield', defaultEnabled: true, mandatory: true, dependencies: ['user_management'], requiredPlan: 'free', requiredPermissions: ['user_management'], routes: ['/users'], navKeys: [] },
  { key: 'subscription_management', name: 'Subscription Management', description: 'SaaS plan selection, Razorpay checkout, and subscription status.', category: 'Core System', icon: 'CreditCard', defaultEnabled: true, mandatory: true, dependencies: [], requiredPlan: 'free', requiredPermissions: [], routes: ['/plans', '/plans/:id/checkout'], navKeys: ['plans'] },
  { key: 'feature_management', name: 'Feature Management', description: 'Centralized workspace module customization, presets, and feature toggles.', category: 'Core System', icon: 'Sliders', defaultEnabled: true, mandatory: true, dependencies: ['business_settings'], requiredPlan: 'free', requiredPermissions: [], routes: ['/settings/features'], navKeys: [] },
  { key: 'branch_management', name: 'Branch Management', description: 'Multi-branch locations, license tracking, and active branch switching.', category: 'Core System', icon: 'Building2', defaultEnabled: true, mandatory: true, dependencies: [], requiredPlan: 'free', requiredPermissions: ['branch_management'], routes: ['/branches'], navKeys: ['branches'] },

  // Sales & Billing
  { key: 'retail_billing', name: 'Retail POS Billing', description: 'Point-of-sale counter billing, FEFO batch picking, split payments, and receipts.', category: 'Sales & Billing', icon: 'ShoppingCart', defaultEnabled: true, mandatory: false, dependencies: ['medicine_management', 'inventory_management'], requiredPlan: 'free', requiredPermissions: ['invoice_management'], routes: ['/billing'], navKeys: ['billing'] },
  { key: 'wholesale_billing', name: 'Wholesale Billing', description: 'B2B distributor billing, bulk pricing tiers, credit limits, and salesman commission.', category: 'Sales & Billing', icon: 'Landmark', defaultEnabled: true, mandatory: false, dependencies: ['inventory_management'], requiredPlan: 'free', requiredPermissions: ['invoice_management'], routes: ['/wholesale'], navKeys: ['wholesale'], legacyOptionalModule: OptionalModule.WHOLESALE },
  { key: 'invoice_management', name: 'Invoice Management', description: 'Invoice history, payment collection, cancellations, and GST/PDF exports.', category: 'Sales & Billing', icon: 'Receipt', defaultEnabled: true, mandatory: false, dependencies: ['retail_billing'], requiredPlan: 'free', requiredPermissions: ['invoice_management'], routes: ['/invoices'], navKeys: ['invoices'] },
  { key: 'digital_invoice_sharing', name: 'Digital Invoice Sharing', description: 'Secure shareable invoice links, public bill viewer, WhatsApp sharing, and PDF downloads.', category: 'Sales & Billing', icon: 'Share2', defaultEnabled: true, mandatory: false, parentFeature: 'invoice_management', dependencies: ['invoice_management'], requiredPlan: 'free', requiredPermissions: ['invoice_management'], routes: [], navKeys: [] },
  { key: 'promotional_schemes', name: 'Promotional Schemes', description: 'Buy-X-Get-Y and quantity-slab promotional pricing applied at billing.', category: 'Sales & Billing', icon: 'Tag', defaultEnabled: true, mandatory: false, dependencies: ['retail_billing'], requiredPlan: 'free', requiredPermissions: ['scheme_management'], routes: ['/schemes'], navKeys: ['schemes'], legacyOptionalModule: OptionalModule.SCHEMES },
  { key: 'salesman_management', name: 'Salesman Management', description: 'Wholesale field salesmen, territories, and commission tracking.', category: 'Sales & Billing', icon: 'UserRoundCog', defaultEnabled: true, mandatory: false, dependencies: ['wholesale_billing'], requiredPlan: 'free', requiredPermissions: ['invoice_management'], routes: ['/salesmen'], navKeys: ['salesmen'], legacyOptionalModule: OptionalModule.WHOLESALE },
  { key: 'cash_register', name: 'Cash Register & Shift Closing', description: 'POS cash drawer opening/closing, denomination counts, and variance reconciliation.', category: 'Sales & Billing', icon: 'Wallet', defaultEnabled: true, mandatory: false, dependencies: ['retail_billing'], requiredPlan: 'free', requiredPermissions: ['invoice_management'], routes: ['/cash-registers'], navKeys: ['cashRegisters'] },
  { key: 'offline_billing', name: 'Offline Billing', description: 'Queue retail POS invoices locally when offline and auto-sync on reconnect.', category: 'Sales & Billing', icon: 'WifiOff', defaultEnabled: true, mandatory: false, parentFeature: 'retail_billing', dependencies: ['retail_billing'], requiredPlan: 'free', requiredPermissions: ['invoice_management'], routes: [], navKeys: [] },

  // Medicine & Inventory
  { key: 'central_medicine_db', name: 'Central Medicine Database', description: 'Global medicine catalog search and one-click import into store inventory.', category: 'Medicine & Inventory', icon: 'BookOpen', defaultEnabled: true, mandatory: false, dependencies: ['medicine_management'], requiredPlan: 'free', requiredPermissions: ['medicine_management'], routes: [], navKeys: [] },
  { key: 'medicine_management', name: 'Medicine Management', description: 'Medicine master catalog, schedules (OTC/H/H1/X), HSN codes, and GST rates.', category: 'Medicine & Inventory', icon: 'Pill', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: ['medicine_management'], routes: ['/medicines'], navKeys: ['medicines'] },
  { key: 'inventory_management', name: 'Inventory & Batch Management', description: 'Batch tracking, expiry alerts, low-stock thresholds, and stock ledger.', category: 'Medicine & Inventory', icon: 'Layers', defaultEnabled: true, mandatory: false, dependencies: ['medicine_management'], requiredPlan: 'free', requiredPermissions: ['batch_management'], routes: ['/inventory'], navKeys: ['inventory'] },
  { key: 'stock_transfers', name: 'Stock Transfers', description: 'Inter-branch stock transfer requests, dispatch notes, and receiving.', category: 'Medicine & Inventory', icon: 'ArrowLeftRight', defaultEnabled: true, mandatory: false, dependencies: ['inventory_management'], requiredPlan: 'free', requiredPermissions: ['stock_transfer_management'], routes: ['/stock-transfers'], navKeys: ['stockTransfers'], legacyOptionalModule: OptionalModule.STOCK_TRANSFERS },
  { key: 'stock_audit', name: 'Physical Stock Audit', description: 'Cycle counts, physical vs system variance reconciliation, and audit sign-off.', category: 'Medicine & Inventory', icon: 'ClipboardCheck', defaultEnabled: true, mandatory: false, dependencies: ['inventory_management'], requiredPlan: 'free', requiredPermissions: ['batch_management'], routes: ['/stock-audits'], navKeys: ['stockAudits'] },
  { key: 'medicine_recall', name: 'Medicine Recall', description: 'Batch-level regulatory recalls, quarantine, and affected-customer tracing.', category: 'Medicine & Inventory', icon: 'ShieldAlert', defaultEnabled: true, mandatory: false, dependencies: ['inventory_management'], requiredPlan: 'free', requiredPermissions: ['batch_management'], routes: ['/recalls'], navKeys: ['recalls'] },
  { key: 'expiry_returns', name: 'Expiry Return Management', description: 'Near-expiry batch returns to suppliers and credit note tracking.', category: 'Medicine & Inventory', icon: 'RotateCcw', defaultEnabled: true, mandatory: false, dependencies: ['inventory_management', 'supplier_management'], requiredPlan: 'free', requiredPermissions: ['purchase_order_management'], routes: ['/expiry-returns'], navKeys: ['expiryReturns'] },
  { key: 'barcode_qr_labels', name: 'Barcode & QR Labels', description: 'Generate and print thermal or A4 barcode/QR stickers for medicine batches.', category: 'Medicine & Inventory', icon: 'QrCode', defaultEnabled: true, mandatory: false, parentFeature: 'medicine_management', dependencies: ['medicine_management'], requiredPlan: 'free', requiredPermissions: ['medicine_management'], routes: [], navKeys: [] },
  { key: 'assets_cold_chain', name: 'Assets & Cold Chain', description: 'Cold-storage equipment register and temperature excursion monitoring.', category: 'Medicine & Inventory', icon: 'Snowflake', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: ['asset_management'], routes: ['/assets'], navKeys: ['assets'], legacyOptionalModule: OptionalModule.ASSETS_COLD_CHAIN },

  // Purchase & Supplier Management
  { key: 'supplier_management', name: 'Supplier Management', description: 'Distributor directory, GSTIN, credit terms, and supplier catalog mapping.', category: 'Purchase & Supplier Management', icon: 'Truck', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: ['supplier_management'], routes: ['/suppliers'], navKeys: ['suppliers'] },
  { key: 'purchase_orders', name: 'Purchase Orders & GRN', description: 'Create POs, receive goods into batch inventory, and process purchase returns.', category: 'Purchase & Supplier Management', icon: 'ClipboardList', defaultEnabled: true, mandatory: false, dependencies: ['supplier_management', 'medicine_management'], requiredPlan: 'free', requiredPermissions: ['purchase_order_management'], routes: ['/purchase-orders'], navKeys: ['purchaseOrders'] },
  { key: 'rfq_management', name: 'RFQ & Quote Comparison', description: 'Request supplier quotations and compare rates before issuing POs.', category: 'Purchase & Supplier Management', icon: 'FileQuestion', defaultEnabled: true, mandatory: false, dependencies: ['supplier_management'], requiredPlan: 'free', requiredPermissions: ['purchase_order_management'], routes: ['/rfq'], navKeys: ['rfq'] },
  { key: 'supplier_portal', name: 'Supplier Portal', description: 'Self-service portal for distributors to view POs and submit quotes.', category: 'Purchase & Supplier Management', icon: 'ExternalLink', defaultEnabled: true, mandatory: false, dependencies: ['supplier_management', 'purchase_orders'], requiredPlan: 'free', requiredPermissions: ['supplier_management'], routes: ['/supplier-portal/*'], navKeys: [] },
  { key: 'auto_reordering', name: 'Automated Reordering', description: 'Auto-draft purchase orders when stock hits low-stock thresholds.', category: 'Purchase & Supplier Management', icon: 'Sparkles', defaultEnabled: true, mandatory: false, parentFeature: 'purchase_orders', dependencies: ['purchase_orders', 'inventory_management'], requiredPlan: 'free', requiredPermissions: ['purchase_order_management'], routes: [], navKeys: [] },
  { key: 'bill_import_extraction', name: 'Supplier Invoice Extraction', description: 'Scan or upload supplier purchase bills to auto-populate PO line items.', category: 'Purchase & Supplier Management', icon: 'ScanLine', defaultEnabled: true, mandatory: false, parentFeature: 'purchase_orders', dependencies: ['purchase_orders'], requiredPlan: 'free', requiredPermissions: ['purchase_order_management'], routes: [], navKeys: [] },

  // Customer & CRM
  { key: 'customer_management', name: 'Customer Management & Ledger', description: 'Customer profiles, credit dues, ledger statements, and loyalty balances.', category: 'Customer & CRM', icon: 'Users', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: ['customer_management'], routes: ['/customers'], navKeys: ['customers'] },
  { key: 'doctors_prescriptions', name: 'Doctors & Prescriptions', description: 'Doctor directory, e-prescriptions, and drug allergy/interaction safety checks.', category: 'Customer & CRM', icon: 'Stethoscope', defaultEnabled: true, mandatory: false, dependencies: ['customer_management'], requiredPlan: 'free', requiredPermissions: ['prescription_management'], routes: ['/prescriptions'], navKeys: ['prescriptions'], legacyOptionalModule: OptionalModule.PRESCRIPTIONS },
  { key: 'insurance_claims', name: 'Insurance & TPA Claims', description: 'Co-payment calculation, insurer tracking, and claim reimbursement status.', category: 'Customer & CRM', icon: 'ShieldPlus', defaultEnabled: true, mandatory: false, dependencies: ['customer_management', 'invoice_management'], requiredPlan: 'free', requiredPermissions: ['insurance_management'], routes: ['/insurance-claims'], navKeys: ['insuranceClaims'], legacyOptionalModule: OptionalModule.INSURANCE },
  { key: 'crm_marketing', name: 'CRM, Loyalty & Campaigns', description: 'SMS/WhatsApp/email campaigns, customer feedback, loyalty tiers, and refill reminders.', category: 'Customer & CRM', icon: 'Megaphone', defaultEnabled: true, mandatory: false, dependencies: ['customer_management'], requiredPlan: 'free', requiredPermissions: ['crm_management'], routes: ['/crm'], navKeys: ['crm'], legacyOptionalModule: OptionalModule.CRM },
  { key: 'online_store', name: 'Online Store', description: 'Customer online storefront ordering and prescription order fulfillment.', category: 'Customer & CRM', icon: 'Store', defaultEnabled: true, mandatory: false, dependencies: ['medicine_management', 'customer_management'], requiredPlan: 'trial_or_paid', requiredPlanLabel: 'Trial or Paid Plan', requiredPermissions: ['online_store_management'], routes: ['/online-store'], navKeys: ['onlineStore'], legacyOptionalModule: OptionalModule.ONLINE_STORE_SFA },

  // Accounting & Finance
  { key: 'expenses', name: 'Expenses', description: 'Operating expense tracking, categories, and vendor payouts.', category: 'Accounting & Finance', icon: 'Wallet', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: ['expense_management'], routes: ['/expenses'], navKeys: ['expenses'] },
  { key: 'accounting_ui', name: 'Accounting & Financial Reports', description: 'P&L, Trial Balance, Balance Sheet, GST reports, and cash/bank ledger views.', category: 'Accounting & Finance', icon: 'BarChart3', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: ['report_management'], routes: ['/reports'], navKeys: ['reports'] },

  // HR & Field Sales
  { key: 'hr_payroll', name: 'HR & Payroll', description: 'Employee attendance, shift check-ins, leave approvals, and payroll runs.', category: 'HR & Field Sales', icon: 'Briefcase', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: ['hr_management'], routes: ['/hr'], navKeys: ['hr'], legacyOptionalModule: OptionalModule.HR },
  { key: 'sfa_field_sales', name: 'SFA & Field Sales (MR)', description: 'Medical rep DCR, tour plans, territory mapping, samples, and field expenses.', category: 'HR & Field Sales', icon: 'MapPin', defaultEnabled: true, mandatory: false, parentFeature: 'online_store', dependencies: ['online_store'], requiredPlan: 'trial_or_paid', requiredPlanLabel: 'Trial or Paid Plan', requiredPermissions: ['online_store_management'], routes: [], navKeys: [], legacyOptionalModule: OptionalModule.ONLINE_STORE_SFA },

  // AI Features
  { key: 'ai_business_assistant', name: 'AI Business Assistant', description: 'Weekly business pulse and AI-powered operational intelligence.', category: 'AI Features', icon: 'Sparkles', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: [], routes: ['/ai-assistant'], navKeys: ['aiAssistant'] },
  { key: 'ai_purchase_assistant', name: 'AI Purchase Assistant', description: 'Smart reorder quantity suggestions and one-click draft PO generation.', category: 'AI Features', icon: 'ShoppingCart', defaultEnabled: true, mandatory: false, parentFeature: 'ai_business_assistant', dependencies: ['ai_business_assistant', 'purchase_orders'], requiredPlan: 'free', requiredPermissions: [], routes: [], navKeys: [] },
  { key: 'ai_expiry_risk', name: 'Expiry Risk Prediction', description: 'Predict unsold near-expiry stock and recommend clearance or returns.', category: 'AI Features', icon: 'AlertTriangle', defaultEnabled: true, mandatory: false, parentFeature: 'ai_business_assistant', dependencies: ['ai_business_assistant', 'inventory_management'], requiredPlan: 'free', requiredPermissions: [], routes: [], navKeys: [] },
  { key: 'ai_demand_forecast', name: 'Demand Forecasting', description: 'Statistical weekly/monthly demand projections per medicine.', category: 'AI Features', icon: 'TrendingUp', defaultEnabled: true, mandatory: false, parentFeature: 'ai_business_assistant', dependencies: ['ai_business_assistant', 'inventory_management'], requiredPlan: 'free', requiredPermissions: [], routes: [], navKeys: [] },
  { key: 'ai_nl_reports', name: 'Natural Language Reports', description: 'Ask plain-English questions about sales, stock, and dues.', category: 'AI Features', icon: 'MessageSquare', defaultEnabled: true, mandatory: false, parentFeature: 'ai_business_assistant', dependencies: ['ai_business_assistant'], requiredPlan: 'free', requiredPermissions: [], routes: [], navKeys: [] },
  { key: 'ai_bill_import', name: 'AI Bill Import', description: 'Automatically extract medicine details from supplier invoice images and PDFs and import verified information into inventory.', category: 'AI Features', icon: 'ScanLine', defaultEnabled: true, mandatory: false, dependencies: ['medicine_management', 'inventory_management'], requiredPlan: 'free', requiredPermissions: ['purchase_order_management'], routes: ['/ai-bill-import', '/ai-bill-import/history'], navKeys: ['aiBillImport'] },

  // Additional Modules
  { key: 'integration_hub', name: 'Integration Hub', description: 'Sync data with Marg ERP 9+, Tally, Busy, Vyapar, and external ERPs.', category: 'Additional Modules', icon: 'Network', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: [], routes: ['/integrations'], navKeys: ['integrations'], legacyOptionalModule: OptionalModule.INTEGRATION_HUB },
  { key: 'notifications', name: 'Notifications', description: 'In-app alert bell, low-stock/expiry alerts, and email/SMS notifications.', category: 'Additional Modules', icon: 'Bell', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: [], routes: [], navKeys: [] },
  { key: 'compliance_management', name: 'Compliance Management', description: 'Schedule H/H1/X narcotic registers, drug license renewals, and audit logs.', category: 'Additional Modules', icon: 'ShieldCheck', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: ['compliance_management'], routes: ['/compliance'], navKeys: ['compliance'] },
  { key: 'system_admin', name: 'System Admin & Backups', description: 'Database backups, system health diagnostics, and archival utilities.', category: 'Additional Modules', icon: 'DatabaseBackup', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: [], routes: ['/admin'], navKeys: ['systemAdmin'] },
  { key: 'support_tickets', name: 'Support Tickets', description: 'Submit and track PharmaCore support requests.', category: 'Additional Modules', icon: 'LifeBuoy', defaultEnabled: true, mandatory: false, dependencies: [], requiredPlan: 'free', requiredPermissions: [], routes: ['/support'], navKeys: ['support'] },
];

export const FEATURE_MAP = new Map<FeatureKey, FeatureDefinition>(
  FEATURE_REGISTRY.map((f) => [f.key, f]),
);

export const MANDATORY_FEATURE_KEYS: FeatureKey[] = FEATURE_REGISTRY.filter((f) => f.mandatory).map((f) => f.key);

export function getMissingDependencies(target: FeatureKey, currentEnabled: Set<FeatureKey>): FeatureKey[] {
  const missing = new Set<FeatureKey>();
  const visit = (key: FeatureKey) => {
    const def = FEATURE_MAP.get(key);
    if (!def) return;
    for (const dep of def.dependencies) {
      if (!currentEnabled.has(dep) && !missing.has(dep)) {
        missing.add(dep);
        visit(dep);
      }
    }
  };
  visit(target);
  return Array.from(missing);
}

export function getEnabledDependents(target: FeatureKey, currentEnabled: Set<FeatureKey>): FeatureKey[] {
  const dependents = new Set<FeatureKey>();
  const visit = (key: FeatureKey) => {
    for (const def of FEATURE_REGISTRY) {
      if (def.key !== key && currentEnabled.has(def.key) && def.dependencies.includes(key) && !dependents.has(def.key)) {
        dependents.add(def.key);
        visit(def.key);
      }
    }
  };
  visit(target);
  return Array.from(dependents);
}
