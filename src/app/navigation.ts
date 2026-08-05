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
  Stethoscope,
  Wallet,
  BarChart3,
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
} from 'lucide-react';
import { Role, OptionalModule } from '@/shared/types';

export type NavGroupLabel = 'Main' | 'Sales' | 'Inventory' | 'Purchasing' | 'Patient Care' | 'Finance' | 'People' | 'Organization';

export interface NavigationLink {
  name: string;
  key: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
  group: NavGroupLabel;
  /** If set, this link only shows when the business has this optional module enabled. */
  optionalModule?: OptionalModule;
}

export const ALL_ROLES: readonly Role[] = Object.values(Role) as Role[];

const MANAGEMENT_ROLES = [Role.OWNER, Role.SUPER_ADMIN, Role.ADMIN];
const INVENTORY_ROLES = [...MANAGEMENT_ROLES, Role.INVENTORY_MANAGER];
const BILLING_ROLES = [...MANAGEMENT_ROLES, Role.PHARMACIST];
const FINANCE_ROLES = [...MANAGEMENT_ROLES, Role.ACCOUNTANT];

export const NAVIGATION_LINKS: NavigationLink[] = [
  { name: 'Dashboard', key: 'dashboard', path: '/', icon: LayoutDashboard, roles: [...ALL_ROLES], group: 'Main' },

  { name: 'Billing (POS)', key: 'billing', path: '/billing', icon: ShoppingCart, roles: BILLING_ROLES, group: 'Sales' },
  { name: 'Invoices', key: 'invoices', path: '/invoices', icon: Receipt, roles: BILLING_ROLES, group: 'Sales' },
  { name: 'Customers', key: 'customers', path: '/customers', icon: Users, roles: [...ALL_ROLES], group: 'Sales' },
  { name: 'Insurance Claims', key: 'insuranceClaims', path: '/insurance-claims', icon: ShieldPlus, roles: FINANCE_ROLES, group: 'Sales', optionalModule: OptionalModule.INSURANCE },
  { name: 'Online Store & SFA', key: 'onlineStore', path: '/online-store', icon: Store, roles: [...MANAGEMENT_ROLES, Role.FIELD_REP], group: 'Sales', optionalModule: OptionalModule.ONLINE_STORE_SFA },
  { name: 'Schemes & Offers', key: 'schemes', path: '/schemes', icon: Tag, roles: BILLING_ROLES, group: 'Sales', optionalModule: OptionalModule.SCHEMES },
  { name: 'Wholesale Billing', key: 'wholesale', path: '/wholesale', icon: Landmark, roles: BILLING_ROLES, group: 'Sales', optionalModule: OptionalModule.WHOLESALE },
  { name: 'Salesmen', key: 'salesmen', path: '/salesmen', icon: UserRoundCog, roles: MANAGEMENT_ROLES, group: 'Sales', optionalModule: OptionalModule.WHOLESALE },

  { name: 'Medicines', key: 'medicines', path: '/medicines', icon: Pill, roles: [...ALL_ROLES], group: 'Inventory' },
  { name: 'Stock Transfers', key: 'stockTransfers', path: '/stock-transfers', icon: ArrowLeftRight, roles: INVENTORY_ROLES, group: 'Inventory', optionalModule: OptionalModule.STOCK_TRANSFERS },
  { name: 'Assets & Cold-Chain', key: 'assets', path: '/assets', icon: Snowflake, roles: INVENTORY_ROLES, group: 'Inventory', optionalModule: OptionalModule.ASSETS_COLD_CHAIN },

  { name: 'Suppliers', key: 'suppliers', path: '/suppliers', icon: Truck, roles: INVENTORY_ROLES, group: 'Purchasing' },
  { name: 'Purchase Orders', key: 'purchaseOrders', path: '/purchase-orders', icon: ClipboardList, roles: INVENTORY_ROLES, group: 'Purchasing' },

  { name: 'Doctors & Prescriptions', key: 'prescriptions', path: '/prescriptions', icon: Stethoscope, roles: BILLING_ROLES, group: 'Patient Care', optionalModule: OptionalModule.PRESCRIPTIONS },

  { name: 'Expenses', key: 'expenses', path: '/expenses', icon: Wallet, roles: FINANCE_ROLES, group: 'Finance' },
  { name: 'Reports', key: 'reports', path: '/reports', icon: BarChart3, roles: FINANCE_ROLES, group: 'Finance' },
  { name: 'Compliance', key: 'compliance', path: '/compliance', icon: ShieldCheck, roles: FINANCE_ROLES, group: 'Finance' },

  { name: 'CRM & Marketing', key: 'crm', path: '/crm', icon: Megaphone, roles: [...MANAGEMENT_ROLES, Role.MARKETING], group: 'People', optionalModule: OptionalModule.CRM },
  { name: 'HR & Payroll', key: 'hr', path: '/hr', icon: Briefcase, roles: [...MANAGEMENT_ROLES, Role.HR_MANAGER], group: 'People', optionalModule: OptionalModule.HR },

  { name: 'Branches', key: 'branches', path: '/branches', icon: Building2, roles: MANAGEMENT_ROLES, group: 'Organization' },
  { name: 'Users', key: 'users', path: '/users', icon: UserCog, roles: MANAGEMENT_ROLES, group: 'Organization' },
  { name: 'Support Tickets', key: 'support', path: '/support', icon: LifeBuoy, roles: [...ALL_ROLES], group: 'Organization' },
  { name: 'System Admin', key: 'systemAdmin', path: '/admin', icon: DatabaseBackup, roles: [Role.OWNER, Role.SUPER_ADMIN], group: 'Organization' },
  { name: 'Integration Hub', key: 'integrations', path: '/integrations', icon: Network, roles: MANAGEMENT_ROLES, group: 'Organization', optionalModule: OptionalModule.INTEGRATION_HUB },
  { name: 'Settings', key: 'settings', path: '/settings', icon: Settings, roles: MANAGEMENT_ROLES, group: 'Organization' },
];

export const getNavigationLink = (path: string) =>
  NAVIGATION_LINKS.find((link) => link.path === path) ?? NAVIGATION_LINKS[0];

export const getVisibleLinks = (role: Role, enabledModules: OptionalModule[]) =>
  NAVIGATION_LINKS.filter(
    (link) => link.roles.includes(role) && (!link.optionalModule || enabledModules.includes(link.optionalModule)),
  );

export const getGroupedVisibleLinks = (
  role: Role,
  enabledModules: OptionalModule[],
): { label: NavGroupLabel; links: NavigationLink[] }[] => {
  const order: NavGroupLabel[] = ['Main', 'Sales', 'Inventory', 'Purchasing', 'Patient Care', 'Finance', 'People', 'Organization'];
  return order
    .map((label) => ({ label, links: getVisibleLinks(role, enabledModules).filter((link) => link.group === label) }))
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
