import React, { lazy } from 'react';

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
const Plans = named(() => import('@/features/plans'), 'Plans');
const PlanCheckout = named(() => import('@/features/plans'), 'Checkout');
const AiAssistant = named(() => import('@/features/ai-assistant'), 'AiAssistant');
const OnboardingWizard = named(() => import('@/features/onboarding'), 'OnboardingWizard');

export interface AppRouteDefinition {
  path: string;
  element: React.ReactElement;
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
  '/plans': () => import('@/features/plans'),
  '/plans/:id/checkout': () => import('@/features/plans'),
  '/expiry-returns': () => import('@/features/expiry-return'),
  '/cash-registers': () => import('@/features/cash-register'),
  '/stock-audits': () => import('@/features/stock-audit'),
  '/recalls': () => import('@/features/recall'),
  '/ai-assistant': () => import('@/features/ai-assistant'),
  '/onboarding': () => import('@/features/onboarding'),
};

/** Warms the chunk behind a path, if there is one. Never throws. */
export const prefetchRoute = (path: string): void => {
  void PREFETCH[path]?.().catch(() => undefined);
};

const withPrefetch = (path: string, element: React.ReactElement): AppRouteDefinition => ({
  path,
  element,
  prefetch: () => prefetchRoute(path),
});

export const AUTH_ROUTES: AppRouteDefinition[] = [
  withPrefetch('/login', <Auth />),
  withPrefetch('/register', <Auth />),
  withPrefetch('/forgot', <Auth />),
  withPrefetch('/reset', <Auth />),
];

export const PROTECTED_ROUTES: AppRouteDefinition[] = [
  withPrefetch('/', <Dashboard />),
  withPrefetch('/medicines', <Medicines />),
  withPrefetch('/inventory', <Inventory />),
  withPrefetch('/customers', <Customers />),
  withPrefetch('/billing', <Billing />),
  withPrefetch('/cash-registers', <CashRegisters />),
  withPrefetch('/invoices', <Invoices />),
  withPrefetch('/suppliers', <Suppliers />),
  withPrefetch('/purchase-orders', <PurchaseOrders />),
  withPrefetch('/expiry-returns', <ExpiryReturns />),
  withPrefetch('/rfq', <RFQs />),
  withPrefetch('/stock-transfers', <StockTransfers />),
  withPrefetch('/stock-audits', <StockAudits />),
  withPrefetch('/recalls', <Recalls />),
  withPrefetch('/schemes', <Schemes />),
  withPrefetch('/wholesale', <WholesaleBilling />),
  withPrefetch('/salesmen', <Salesmen />),
  withPrefetch('/integrations', <IntegrationHub />),
  withPrefetch('/prescriptions', <DoctorsAndPrescriptions />),
  withPrefetch('/expenses', <Expenses />),
  withPrefetch('/reports', <Reports />),
  withPrefetch('/compliance', <Compliance />),
  withPrefetch('/crm', <CRMAndMarketing />),
  withPrefetch('/insurance-claims', <InsuranceClaims />),
  withPrefetch('/hr', <HRAndPayroll />),
  withPrefetch('/assets', <AssetsAndColdChain />),
  withPrefetch('/online-store', <OnlineStoreAndSFA />),
  withPrefetch('/branches', <Branches />),
  withPrefetch('/users', <Users />),
  withPrefetch('/support', <SupportTickets />),
  withPrefetch('/admin', <SystemAdmin />),
  withPrefetch('/settings', <Settings />),
  withPrefetch('/plans', <Plans />),
  withPrefetch('/plans/:id/checkout', <PlanCheckout />),
  withPrefetch('/ai-assistant', <AiAssistant />),
  withPrefetch('/onboarding', <OnboardingWizard />),
];
