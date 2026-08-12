import React from 'react';
import { Auth } from '@/features/auth';
import { Dashboard } from '@/features/dashboard';
import { Medicines } from '@/features/medicine';
import { Inventory } from '@/features/inventory';
import { Customers } from '@/features/customer';
import { Billing } from '@/features/billing';
import { Invoices } from '@/features/invoice';
import { Suppliers } from '@/features/supplier';
import { PurchaseOrders } from '@/features/purchase-order';
import { RFQs } from '@/features/rfq';
import { StockTransfers } from '@/features/stock-transfer';
import { Schemes } from '@/features/scheme';
import { WholesaleBilling } from '@/features/wholesale';
import { Salesmen } from '@/features/salesman';
import { IntegrationHub } from '@/features/integration';
import { DoctorsAndPrescriptions } from '@/features/doctor';
import { Expenses } from '@/features/expense';
import { Reports } from '@/features/reports';
import { Compliance } from '@/features/compliance';
import { CRMAndMarketing } from '@/features/crm';
import { InsuranceClaims } from '@/features/insurance';
import { HRAndPayroll } from '@/features/hr';
import { AssetsAndColdChain } from '@/features/asset';
import { OnlineStoreAndSFA } from '@/features/online-store';
import { Branches } from '@/features/branch';
import { Users } from '@/features/user';
import { SupportTickets } from '@/features/support';
import { SystemAdmin } from '@/features/system-admin';
import { Settings } from '@/features/settings';

export interface AppRouteDefinition {
  path: string;
  element: React.ReactElement;
}

export const AUTH_ROUTES: AppRouteDefinition[] = [
  { path: '/login', element: <Auth /> },
  { path: '/register', element: <Auth /> },
  { path: '/forgot', element: <Auth /> },
  { path: '/reset', element: <Auth /> },
];

export const PROTECTED_ROUTES: AppRouteDefinition[] = [
  { path: '/', element: <Dashboard /> },
  { path: '/medicines', element: <Medicines /> },
  { path: '/inventory', element: <Inventory /> },
  { path: '/customers', element: <Customers /> },
  { path: '/billing', element: <Billing /> },
  { path: '/invoices', element: <Invoices /> },
  { path: '/suppliers', element: <Suppliers /> },
  { path: '/purchase-orders', element: <PurchaseOrders /> },
  { path: '/rfq', element: <RFQs /> },
  { path: '/stock-transfers', element: <StockTransfers /> },
  { path: '/schemes', element: <Schemes /> },
  { path: '/wholesale', element: <WholesaleBilling /> },
  { path: '/salesmen', element: <Salesmen /> },
  { path: '/integrations', element: <IntegrationHub /> },
  { path: '/prescriptions', element: <DoctorsAndPrescriptions /> },
  { path: '/expenses', element: <Expenses /> },
  { path: '/reports', element: <Reports /> },
  { path: '/compliance', element: <Compliance /> },
  { path: '/crm', element: <CRMAndMarketing /> },
  { path: '/insurance-claims', element: <InsuranceClaims /> },
  { path: '/hr', element: <HRAndPayroll /> },
  { path: '/assets', element: <AssetsAndColdChain /> },
  { path: '/online-store', element: <OnlineStoreAndSFA /> },
  { path: '/branches', element: <Branches /> },
  { path: '/users', element: <Users /> },
  { path: '/support', element: <SupportTickets /> },
  { path: '/admin', element: <SystemAdmin /> },
  { path: '/settings', element: <Settings /> },
];
