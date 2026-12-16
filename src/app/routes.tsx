import React, { lazy } from 'react';
import type { FeatureKey } from '@/shared/features/featureRegistry';

/**
 * Route table — every page is code-split.
 *
 * These were static imports, which meant one bundle carrying all 28 feature
 * pages plus everything they pull in (xlsx, quill, jsbarcode): 1.76MB
 * before a pharmacist could see the login form, for a session that might only
 * ever visit Billing. Each route is now its own chunk, fetched when first
 * navigated to and cached by the browser thereafter.
 *
 * Every feature barrel is a single named re-export (`export { Medicines } from
 * './pages/Medicines'`), so `named()` below just adapts that to the default
 * export React.lazy expects — no barrel changes needed, and nothing outside
 * this file has to know the pages are lazy.
 */

/** Adapts a named export to the default export React.lazy requires. */
const named = <T extends Record<string, unknown>>(
  loader: () => Promise<T>,
  key: keyof T,
) => lazy(() => loader().then((m) => ({ default: m[key] as React.ComponentType })));

/* ── Auth ─────────────────────────────────────────────────────────────────── */
const Auth = named(() => import('@/features/auth'), 'Auth');

/* ── Protected pages ──────────────────────────────────────────────────────── */
const Dashboard = named(() => import('@/features/dashboard'), 'Dashboard');
const Medicines = named(() => import('@/features/medicine'), 'Medicines');
const Inventory = named(() => import('@/features/inventory'), 'Inventory');
const Customers = named(() => import('@/features/customer'), 'Customers');
const Billing = named(() => import('@/features/billing'), 'Billing');
const CashRegisters = named(() => import('@/features/cash-register'), 'CashRegisters');
const Invoices = named(() => import('@/features/invoice'), 'Invoices');
const Suppliers = named(() => import('@/features/supplier'), 'Suppliers');
const PurchaseOrders = named(() => import('@/features/purchase-order'), 'PurchaseOrders');
const ExpiryReturns = named(() => import('@/features/expiry-return'), 'ExpiryReturns');
const RFQs = named(() => import('@/features/rfq'), 'RFQs');
const StockTransfers = named(() => import('@/features/stock-transfer'), 'StockTransfers');
const StockAudits = named(() => import('@/features/stock-audit'), 'StockAudits');
const Recalls = named(() => import('@/features/recall'), 'Recalls');
const Schemes = named(() => import('@/features/scheme'), 'Schemes');
const WholesaleBilling = named(() => import('@/features/wholesale'), 'WholesaleBilling');
const Salesmen = named(() => import('@/features/salesman'), 'Salesmen');
const IntegrationHub = named(() => import('@/features/integration'), 'IntegrationHub');
const DoctorsAndPrescriptions = named(() => import('@/features/doctor'), 'DoctorsAndPrescriptions');
const Expenses = named(() => import('@/features/expense'), 'Expenses');
const Reports = named(() => import('@/features/reports'), 'Reports');
const Accounting = named(() => import('@/features/accounting'), 'Accounting');
const ActivityLog = named(() => import('@/features/activity-log'), 'ActivityLog');
const ShortBook = named(() => import('@/features/short-book'), 'ShortBook');
const Compliance = named(() => import('@/features/compliance'), 'Compliance');
const CRMAndMarketing = named(() => import('@/features/crm'), 'CRMAndMarketing');
const InsuranceClaims = named(() => import('@/features/insurance'), 'InsuranceClaims');
const HRAndPayroll = named(() => import('@/features/hr'), 'HRAndPayroll');
const AssetsAndColdChain = named(() => import('@/features/asset'), 'AssetsAndColdChain');
const OnlineStoreAndSFA = named(() => import('@/features/online-store'), 'OnlineStoreAndSFA');
const Branches = named(() => import('@/features/branch'), 'Branches');
const Users = named(() => import('@/features/user'), 'Users');
const SupportTickets = named(() => import('@/features/support'), 'SupportTickets');
const SystemAdmin = named(() => import('@/features/system-admin'), 'SystemAdmin');
const Settings = named(() => import('@/features/settings'), 'Settings');
const FeatureManagement = named(() => import('@/features/settings'), 'FeatureManagement');
const Plans = named(() => import('@/features/plans'), 'Plans');
const PlanCheckout = named(() => import('@/features/plans'), 'Checkout');
const AiAssistant = named(() => import('@/features/ai-assistant'), 'AiAssistant');
const AiBillImportPage = named(() => import('@/features/ai-bill-import'), 'AiBillImportPage');
const AiBillImportHistoryPage = named(() => import('@/features/ai-bill-import'), 'AiBillImportHistoryPage');
const OnboardingWizard = named(() => import('@/features/onboarding'), 'OnboardingWizard');

export interface AppRouteDefinition {
  path: string;
  element: React.ReactElement;
  featureKey?: FeatureKey;
  /**
   * Warms this route's chunk. The sidebar calls it on hover/focus, so by the
   * time the click lands the JS is usually already parsed — which is what
   * keeps code splitting from feeling slower than the single bundle it
   * replaced. Safe to call repeatedly; the browser caches the module.
   */
  prefetch: () => void;
}

const PREFETCH: Record<string, () => Promise<unknown>> = {
  // All four auth paths render the same <Auth /> and share one chunk.
  '/login': () => import('@/features/auth'),
  '/register': () => import('@/features/auth'),
  '/forgot': () => import('@/features/auth'),
  '/reset': () => import('@/features/auth'),
  '/': () => import('@/features/dashboard'),
  '/medicines': () => import('@/features/medicine'),
  '/inventory': () => import('@/features/inventory'),
  '/customers': () => import('@/features/customer'),
  '/billing': () => import('@/features/billing'),
  '/invoices': () => import('@/features/invoice'),
  '/suppliers': () => import('@/features/supplier'),
  '/purchase-orders': () => import('@/features/purchase-order'),
  '/rfq': () => import('@/features/rfq'),
  '/stock-transfers': () => import('@/features/stock-transfer'),
  '/schemes': () => import('@/features/scheme'),
  '/wholesale': () => import('@/features/wholesale'),
  '/salesmen': () => import('@/features/salesman'),
  '/integrations': () => import('@/features/integration'),
  '/prescriptions': () => import('@/features/doctor'),
  '/expenses': () => import('@/features/expense'),
  '/reports': () => import('@/features/reports'),
  '/accounting': () => import('@/features/accounting'),
  '/activity-log': () => import('@/features/activity-log'),
  '/short-book': () => import('@/features/short-book'),
  '/compliance': () => import('@/features/compliance'),
  '/crm': () => import('@/features/crm'),
  '/insurance-claims': () => import('@/features/insurance'),
  '/hr': () => import('@/features/hr'),
  '/assets': () => import('@/features/asset'),
  '/online-store': () => import('@/features/online-store'),
  '/branches': () => import('@/features/branch'),
  '/users': () => import('@/features/user'),
  '/support': () => import('@/features/support'),
  '/admin': () => import('@/features/system-admin'),
  '/settings': () => import('@/features/settings'),
  '/settings/features': () => import('@/features/settings'),
  '/plans': () => import('@/features/plans'),
  '/plans/:id/checkout': () => import('@/features/plans'),
  '/expiry-returns': () => import('@/features/expiry-return'),
  '/cash-registers': () => import('@/features/cash-register'),
  '/stock-audits': () => import('@/features/stock-audit'),
  '/recalls': () => import('@/features/recall'),
  '/ai-assistant': () => import('@/features/ai-assistant'),
  '/ai-bill-import': () => import('@/features/ai-bill-import'),
  '/ai-bill-import/history': () => import('@/features/ai-bill-import'),
  '/onboarding': () => import('@/features/onboarding'),
};

/** Warms the chunk behind a path, if there is one. Never throws. */
export const prefetchRoute = (path: string): void => {
  void PREFETCH[path]?.().catch(() => undefined);
};

const withPrefetch = (
  path: string,
  element: React.ReactElement,
  featureKey?: FeatureKey,
): AppRouteDefinition => ({
  path,
  element,
  featureKey,
  prefetch: () => prefetchRoute(path),
});

export const AUTH_ROUTES: AppRouteDefinition[] = [
  withPrefetch('/login', <Auth />),
  withPrefetch('/register', <Auth />),
  withPrefetch('/forgot', <Auth />),
  withPrefetch('/reset', <Auth />),
];

export const PROTECTED_ROUTES: AppRouteDefinition[] = [
  withPrefetch('/', <Dashboard />, 'dashboard'),
  withPrefetch('/medicines', <Medicines />, 'medicine_management'),
  withPrefetch('/inventory', <Inventory />, 'inventory_management'),
  withPrefetch('/customers', <Customers />, 'customer_management'),
  withPrefetch('/billing', <Billing />, 'retail_billing'),
  withPrefetch('/cash-registers', <CashRegisters />, 'cash_register'),
  withPrefetch('/invoices', <Invoices />, 'invoice_management'),
  withPrefetch('/suppliers', <Suppliers />, 'supplier_management'),
  withPrefetch('/purchase-orders', <PurchaseOrders />, 'purchase_orders'),
  withPrefetch('/expiry-returns', <ExpiryReturns />, 'expiry_returns'),
  withPrefetch('/rfq', <RFQs />, 'rfq_management'),
  withPrefetch('/stock-transfers', <StockTransfers />, 'stock_transfers'),
  withPrefetch('/stock-audits', <StockAudits />, 'stock_audit'),
  withPrefetch('/recalls', <Recalls />, 'medicine_recall'),
  withPrefetch('/schemes', <Schemes />, 'promotional_schemes'),
  withPrefetch('/wholesale', <WholesaleBilling />, 'wholesale_billing'),
  withPrefetch('/salesmen', <Salesmen />, 'salesman_management'),
  withPrefetch('/integrations', <IntegrationHub />, 'integration_hub'),
  withPrefetch('/prescriptions', <DoctorsAndPrescriptions />, 'doctors_prescriptions'),
  withPrefetch('/expenses', <Expenses />, 'expenses'),
  withPrefetch('/reports', <Reports />, 'accounting_ui'),
  withPrefetch('/accounting', <Accounting />, 'accounting_ui'),
  withPrefetch('/activity-log', <ActivityLog />),
  withPrefetch('/short-book', <ShortBook />, 'inventory_management'),
  withPrefetch('/compliance', <Compliance />, 'compliance_management'),
  withPrefetch('/crm', <CRMAndMarketing />, 'crm_marketing'),
  withPrefetch('/insurance-claims', <InsuranceClaims />, 'insurance_claims'),
  withPrefetch('/hr', <HRAndPayroll />, 'hr_payroll'),
  withPrefetch('/assets', <AssetsAndColdChain />, 'assets_cold_chain'),
  withPrefetch('/online-store', <OnlineStoreAndSFA />, 'online_store'),
  withPrefetch('/branches', <Branches />, 'branch_management'),
  withPrefetch('/users', <Users />, 'user_management'),
  withPrefetch('/support', <SupportTickets />, 'support_tickets'),
  withPrefetch('/admin', <SystemAdmin />, 'system_admin'),
  withPrefetch('/settings', <Settings />, 'business_settings'),
  withPrefetch('/settings/features', <FeatureManagement />, 'feature_management'),
  withPrefetch('/plans', <Plans />, 'subscription_management'),
  withPrefetch('/plans/:id/checkout', <PlanCheckout />, 'subscription_management'),
  withPrefetch('/ai-assistant', <AiAssistant />, 'ai_business_assistant'),
  withPrefetch('/ai-bill-import', <AiBillImportPage />, 'ai_bill_import'),
  withPrefetch('/ai-bill-import/history', <AiBillImportHistoryPage />, 'ai_bill_import'),
  withPrefetch('/onboarding', <OnboardingWizard />, 'business_settings'),
];
