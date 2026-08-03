import React, { Suspense, lazy, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { BusinessSettingSidebar, MENU } from './BusinessSettingSidebar';
import type { TabKey } from './types';

const VALID_TABS = new Set(MENU.map((m) => m.key));
const DEFAULT_TAB: TabKey = 'company-info';

const BusinessInformation = lazy(() => import('./tabs/BusinessInformation'));
const BankAccounts = lazy(() => import('./tabs/BankAccounts'));
const Verification = lazy(() => import('./tabs/Verification'));
const TaxSettings = lazy(() => import('./tabs/TaxSettings'));
const TermsPolicies = lazy(() => import('./tabs/TermsPolicies'));
const InvoiceTemplates = lazy(() => import('./tabs/InvoiceTemplates'));

function renderTab(tab: TabKey) {
  switch (tab) {
    case 'company-info': return <BusinessInformation />;
    case 'bank-accounts': return <BankAccounts />;
    case 'verification': return <Verification />;
    case 'tax-settings': return <TaxSettings />;
    case 'terms-policies': return <TermsPolicies />;
    case 'invoice-templates': return <InvoiceTemplates />;
    default: return null;
  }
}

export const BusinessSettingLayout: React.FC = () => {
  const business = useSessionStore((s) => s.business);
  const [searchParams, setSearchParams] = useSearchParams();

  const fromUrl = searchParams.get('tab') as TabKey | null;
  const activeTab: TabKey = fromUrl && VALID_TABS.has(fromUrl) ? fromUrl : DEFAULT_TAB;

  useEffect(() => {
    if (searchParams.get('tab') !== activeTab) setSearchParams({ tab: activeTab }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const setActiveTab = (tab: TabKey) => setSearchParams({ tab });

  return (
    <div className="flex items-start gap-5">
      <aside className="w-[240px] shrink-0 hidden md:block sticky top-6 rounded-2xl overflow-hidden border border-slate-200 shadow-sm" style={{ maxHeight: 'calc(100vh - 3rem)' }}>
        <BusinessSettingSidebar
          businessName={business?.businessName ?? 'Business'}
          businessLogo={business?.logoUrl}
          activeTab={activeTab}
          onSelect={setActiveTab}
        />
      </aside>

      <div className="flex-1 min-w-0">
        <Suspense fallback={<div className="text-sm text-slate-400 py-10 text-center">Loading…</div>}>
          {renderTab(activeTab)}
        </Suspense>
      </div>
    </div>
  );
};

export default BusinessSettingLayout;
