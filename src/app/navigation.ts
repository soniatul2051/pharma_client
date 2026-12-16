import type React from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Users,
  Pill,
  ArrowLeftRight,
  Snowflake,
  Truck,
  ClipboardList,
  FileQuestion,
  Stethoscope,
  Wallet,
  BarChart3,
  BookOpen,
  BookMarked,
  ShieldCheck,
  Megaphone,
  ShieldPlus,
  Briefcase,
  Store,
  Building2,
  UserCog,
  Settings,
  LifeBuoy,
  DatabaseBackup,
  Tag,
  Landmark,
  UserRoundCog,
  Network,
  CreditCard,
  RotateCcw,
  ClipboardCheck,
  ShieldAlert,
  Sparkles,
  Sliders,
  Warehouse,
  History,
} from 'lucide-react';
import { Role, OptionalModule } from '@/shared/types';
import type { FeatureKey } from '@/shared/features/featureRegistry';

export type NavGroupLabel = 'Main' | 'Sales' | 'Inventory' | 'Purchasing' | 'Patient Care' | 'Finance' | 'People' | 'Organization';

export interface NavigationLink {
  name: string;
  key: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
  group: NavGroupLabel;
  optionalModule?: OptionalModule;
  featureKey?: FeatureKey;
  resource?: string;
}

export const ALL_ROLES: readonly Role[] = Object.values(Role) as Role[];

const MANAGEMENT_ROLES = [Role.OWNER, Role.SUPER_ADMIN, Role.ADMIN];
const INVENTORY_ROLES = [...MANAGEMENT_ROLES, Role.INVENTORY_MANAGER];
const BILLING_ROLES = [...MANAGEMENT_ROLES, Role.PHARMACIST];
const FINANCE_ROLES = [...MANAGEMENT_ROLES, Role.ACCOUNTANT];

export const NAVIGATION_LINKS: NavigationLink[] = [
  { name: 'Dashboard', key: 'dashboard', path: '/', icon: LayoutDashboard, roles: [...ALL_ROLES], group: 'Main', featureKey: 'dashboard' },

  { name: 'Billing (POS)', key: 'billing', path: '/billing', icon: ShoppingCart, roles: BILLING_ROLES, group: 'Sales', featureKey: 'retail_billing', resource: 'invoice_management' },
  { name: 'Cash Registers', key: 'cashRegisters', path: '/cash-registers', icon: Landmark, roles: BILLING_ROLES, group: 'Sales', featureKey: 'cash_register', resource: 'invoice_management' },
  { name: 'Invoices', key: 'invoices', path: '/invoices', icon: Receipt, roles: BILLING_ROLES, group: 'Sales', featureKey: 'invoice_management', resource: 'invoice_management' },
  { name: 'Customers', key: 'customers', path: '/customers', icon: Users, roles: [...ALL_ROLES], group: 'Sales', featureKey: 'customer_management', resource: 'customer_management' },
  { name: 'Insurance Claims', key: 'insuranceClaims', path: '/insurance-claims', icon: ShieldPlus, roles: FINANCE_ROLES, group: 'Sales', optionalModule: OptionalModule.INSURANCE, featureKey: 'insurance_claims', resource: 'insurance_management' },
  { name: 'Online Store & SFA', key: 'onlineStore', path: '/online-store', icon: Store, roles: [...MANAGEMENT_ROLES, Role.FIELD_REP], group: 'Sales', optionalModule: OptionalModule.ONLINE_STORE_SFA, featureKey: 'online_store', resource: 'online_store_management' },
  { name: 'Schemes & Offers', key: 'schemes', path: '/schemes', icon: Tag, roles: BILLING_ROLES, group: 'Sales', optionalModule: OptionalModule.SCHEMES, featureKey: 'promotional_schemes', resource: 'scheme_management' },
  { name: 'Wholesale Billing', key: 'wholesale', path: '/wholesale', icon: Landmark, roles: BILLING_ROLES, group: 'Sales', optionalModule: OptionalModule.WHOLESALE, featureKey: 'wholesale_billing', resource: 'invoice_management' },
  { name: 'Salesmen', key: 'salesmen', path: '/salesmen', icon: UserRoundCog, roles: MANAGEMENT_ROLES, group: 'Sales', optionalModule: OptionalModule.WHOLESALE, featureKey: 'salesman_management' },

  { name: 'Medicines', key: 'medicines', path: '/medicines', icon: Pill, roles: [...ALL_ROLES], group: 'Inventory', featureKey: 'medicine_management', resource: 'medicine_management' },
  { name: 'Inventory', key: 'inventory', path: '/inventory', icon: Warehouse, roles: [...INVENTORY_ROLES, Role.PHARMACIST], group: 'Inventory', featureKey: 'inventory_management', resource: 'batch_management' },
  { name: 'Short-Book', key: 'shortBook', path: '/short-book', icon: BookMarked, roles: [...INVENTORY_ROLES, Role.PHARMACIST], group: 'Inventory', featureKey: 'inventory_management' },
  { name: 'Stock Transfers', key: 'stockTransfers', path: '/stock-transfers', icon: ArrowLeftRight, roles: INVENTORY_ROLES, group: 'Inventory', optionalModule: OptionalModule.STOCK_TRANSFERS, featureKey: 'stock_transfers', resource: 'stock_transfer_management' },
  { name: 'Stock Audits', key: 'stockAudits', path: '/stock-audits', icon: ClipboardCheck, roles: INVENTORY_ROLES, group: 'Inventory', featureKey: 'stock_audit', resource: 'batch_management' },
  { name: 'Medicine Recalls', key: 'recalls', path: '/recalls', icon: ShieldAlert, roles: INVENTORY_ROLES, group: 'Inventory', featureKey: 'medicine_recall', resource: 'batch_management' },
  { name: 'Assets & Cold-Chain', key: 'assets', path: '/assets', icon: Snowflake, roles: INVENTORY_ROLES, group: 'Inventory', optionalModule: OptionalModule.ASSETS_COLD_CHAIN, featureKey: 'assets_cold_chain', resource: 'asset_management' },

  { name: 'Suppliers', key: 'suppliers', path: '/suppliers', icon: Truck, roles: INVENTORY_ROLES, group: 'Purchasing', featureKey: 'supplier_management', resource: 'supplier_management' },
  { name: 'Purchase Orders', key: 'purchaseOrders', path: '/purchase-orders', icon: ClipboardList, roles: INVENTORY_ROLES, group: 'Purchasing', featureKey: 'purchase_orders', resource: 'purchase_order_management' },
  { name: 'AI Bill Import', key: 'aiBillImport', path: '/ai-bill-import', icon: Sparkles, roles: INVENTORY_ROLES, group: 'Purchasing', featureKey: 'ai_bill_import', resource: 'purchase_order_management' },
  { name: 'Expiry Returns', key: 'expiryReturns', path: '/expiry-returns', icon: RotateCcw, roles: INVENTORY_ROLES, group: 'Purchasing', featureKey: 'expiry_returns', resource: 'purchase_order_management' },
  { name: 'RFQ / Quote Comparison', key: 'rfq', path: '/rfq', icon: FileQuestion, roles: INVENTORY_ROLES, group: 'Purchasing', featureKey: 'rfq_management', resource: 'purchase_order_management' },

  { name: 'Doctors & Prescriptions', key: 'prescriptions', path: '/prescriptions', icon: Stethoscope, roles: BILLING_ROLES, group: 'Patient Care', optionalModule: OptionalModule.PRESCRIPTIONS, featureKey: 'doctors_prescriptions', resource: 'prescription_management' },

  { name: 'Expenses', key: 'expenses', path: '/expenses', icon: Wallet, roles: FINANCE_ROLES, group: 'Finance', featureKey: 'expenses', resource: 'expense_management' },
  { name: 'Reports', key: 'reports', path: '/reports', icon: BarChart3, roles: FINANCE_ROLES, group: 'Finance', featureKey: 'accounting_ui', resource: 'report_management' },
  { name: 'Accounting', key: 'accounting', path: '/accounting', icon: BookOpen, roles: FINANCE_ROLES, group: 'Finance', featureKey: 'accounting_ui' },
  { name: 'AI Assistant', key: 'aiAssistant', path: '/ai-assistant', icon: Sparkles, roles: [...ALL_ROLES], group: 'Finance', featureKey: 'ai_business_assistant' },
  { name: 'Compliance', key: 'compliance', path: '/compliance', icon: ShieldCheck, roles: FINANCE_ROLES, group: 'Finance', featureKey: 'compliance_management', resource: 'compliance_management' },

  { name: 'CRM & Marketing', key: 'crm', path: '/crm', icon: Megaphone, roles: [...MANAGEMENT_ROLES, Role.MARKETING], group: 'People', optionalModule: OptionalModule.CRM, featureKey: 'crm_marketing', resource: 'crm_management' },
  { name: 'HR & Payroll', key: 'hr', path: '/hr', icon: Briefcase, roles: [...MANAGEMENT_ROLES, Role.HR_MANAGER], group: 'People', optionalModule: OptionalModule.HR, featureKey: 'hr_payroll', resource: 'hr_management' },

  { name: 'Branches', key: 'branches', path: '/branches', icon: Building2, roles: MANAGEMENT_ROLES, group: 'Organization', featureKey: 'branch_management', resource: 'branch_management' },
  { name: 'Users', key: 'users', path: '/users', icon: UserCog, roles: MANAGEMENT_ROLES, group: 'Organization', featureKey: 'user_management', resource: 'user_management' },
  { name: 'Support Tickets', key: 'support', path: '/support', icon: LifeBuoy, roles: [...ALL_ROLES], group: 'Organization', featureKey: 'support_tickets' },
  { name: 'System Admin', key: 'systemAdmin', path: '/admin', icon: DatabaseBackup, roles: [Role.OWNER, Role.SUPER_ADMIN], group: 'Organization', featureKey: 'system_admin' },
  { name: 'Activity Log', key: 'activityLog', path: '/activity-log', icon: History, roles: MANAGEMENT_ROLES, group: 'Organization' },
  { name: 'Integration Hub', key: 'integrations', path: '/integrations', icon: Network, roles: MANAGEMENT_ROLES, group: 'Organization', optionalModule: OptionalModule.INTEGRATION_HUB, featureKey: 'integration_hub' },
  { name: 'Plans & Billing', key: 'plans', path: '/plans', icon: CreditCard, roles: [Role.OWNER], group: 'Organization', featureKey: 'subscription_management' },
  { name: 'Settings', key: 'settings', path: '/settings', icon: Settings, roles: MANAGEMENT_ROLES, group: 'Organization', featureKey: 'business_settings' },
  { name: 'Feature Management', key: 'featureManagement', path: '/settings/features', icon: Sliders, roles: MANAGEMENT_ROLES, group: 'Organization', featureKey: 'feature_management' },
  { name: 'Setup Wizard', key: 'onboarding', path: '/onboarding', icon: Sparkles, roles: MANAGEMENT_ROLES, group: 'Organization', featureKey: 'business_settings' },
];

export const getNavigationLink = (path: string) =>
  NAVIGATION_LINKS.find((link) => link.path === path) ??
  // Falls back to a prefix match for nested routes with no nav entry of their
  // own (e.g. /plans/:id/checkout under the /plans link) — same rule
  // getBreadcrumbLabel below already uses, kept in sync so the page title and
  // breadcrumb never disagree about which section a sub-route belongs to.
  NAVIGATION_LINKS.find((link) => path.startsWith(link.path + '/')) ??
  NAVIGATION_LINKS[0];

export const getVisibleLinks = (
  role: Role,
  enabledModules: OptionalModule[],
  hasPermission: (resource: string, action: string) => boolean = () => true,
  isFeatureEnabled: (key?: FeatureKey) => boolean = () => true,
) =>
  NAVIGATION_LINKS.filter(
    (link) =>
      link.roles.includes(role) &&
      (!link.optionalModule || enabledModules.includes(link.optionalModule)) &&
      (!link.featureKey || isFeatureEnabled(link.featureKey)) &&
      (!link.resource || hasPermission(link.resource, 'read')),
  );

export const getGroupedVisibleLinks = (
  role: Role,
  enabledModules: OptionalModule[],
  hasPermission?: (resource: string, action: string) => boolean,
  isFeatureEnabled?: (key?: FeatureKey) => boolean,
): { label: NavGroupLabel; links: NavigationLink[] }[] => {
  const order: NavGroupLabel[] = ['Main', 'Sales', 'Inventory', 'Purchasing', 'Patient Care', 'Finance', 'People', 'Organization'];
  const visible = getVisibleLinks(role, enabledModules, hasPermission, isFeatureEnabled);
  return order
    .map((label) => ({ label, links: visible.filter((link) => link.group === label) }))
    .filter((group) => group.links.length > 0);
};

export const PRIMARY_MOBILE_LINKS: Partial<Record<Role, NavigationLink>> = {
  [Role.OWNER]: getNavigationLink('/billing'),
  [Role.ADMIN]: getNavigationLink('/billing'),
  [Role.SUPER_ADMIN]: getNavigationLink('/branches'),
  [Role.PHARMACIST]: getNavigationLink('/billing'),
  [Role.INVENTORY_MANAGER]: getNavigationLink('/medicines'),
  [Role.ACCOUNTANT]: getNavigationLink('/expenses'),
  [Role.HR_MANAGER]: getNavigationLink('/hr'),
  [Role.MARKETING]: getNavigationLink('/crm'),
  [Role.FIELD_REP]: getNavigationLink('/online-store'),
};

export const getBreadcrumbLabel = (pathname: string): string => {
  const home = 'Home';
  if (pathname === '/') return `${home} / Dashboard`;
  const match = NAVIGATION_LINKS.find((link) => link.path === pathname || pathname.startsWith(link.path + '/'));
  return match ? `${home} / ${match.name}` : `${home} / PharmaCore`;
};
