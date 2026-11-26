import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Landmark, ShieldCheck, Percent, FileText, Receipt, Sliders } from 'lucide-react';
import type { TabKey } from './types';

export interface MenuItem {
  key: TabKey;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const MENU: MenuItem[] = [
  { key: 'company-info', label: 'Company Info', desc: 'Profile, address & GST/license', icon: Building2 },
  { key: 'bank-accounts', label: 'Bank Accounts', desc: 'Bank details & UPI for settlements', icon: Landmark },
  { key: 'verification', label: 'Verification', desc: 'Drug license, GST cert & KYC docs', icon: ShieldCheck },
  { key: 'tax-settings', label: 'Tax Settings', desc: 'GST/IGST/VAT rate catalog', icon: Percent },
  { key: 'terms-policies', label: 'Terms & Policies', desc: 'Sale, quotation & general terms', icon: FileText },
  { key: 'invoice-templates', label: 'Invoice Templates', desc: 'Choose your print format', icon: Receipt },
];

interface Props {
  businessName: string;
  businessLogo?: string | null;
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
}

export const BusinessSettingSidebar: React.FC<Props> = ({ businessName, businessLogo, activeTab, onSelect }) => {
  const initials = businessName.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'B';

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-slate-100">
        <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-500 flex items-center justify-center text-sm font-bold text-white shadow-sm overflow-hidden">
          {businessLogo ? <img src={businessLogo} alt="" className="h-full w-full object-cover" /> : initials}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-800 truncate">{businessName}</p>
          <p className="text-[10px] text-slate-400">Business Settings</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
        {MENU.map((item) => {
          const Icon = item.icon;
          const active = item.key === activeTab;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
              <div className="min-w-0">
                <p className={`text-sm font-semibold leading-none ${active ? 'text-indigo-700' : 'text-slate-700'}`}>{item.label}</p>
                <p className="text-[10px] text-slate-400 mt-0.5 truncate">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="p-2 border-t border-slate-100">
        <Link
          to="/settings/features"
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
        >
          <Sliders className="h-4 w-4 shrink-0 text-indigo-600" />
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-none">Feature Management</p>
            <p className="text-[10px] text-slate-400 mt-0.5 truncate">Enable or disable modules</p>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default BusinessSettingSidebar;
