import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { OPTIONAL_MODULE_CATALOG, type OptionalModule } from '@/shared/types';
import * as businessApi from '@/features/business/api/business.api';

export const Settings: React.FC = () => {
  const setBusiness = useSessionStore((s) => s.setBusiness);
  const { data: business, refetch } = useQuery({ queryKey: ['my-business'], queryFn: businessApi.getMyBusiness });

  const [businessName, setBusinessName] = useState('');
  const [gstin, setGstin] = useState('');
  const [drugLicenseNo, setDrugLicenseNo] = useState('');
  const [enabledModules, setEnabledModules] = useState<OptionalModule[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (business) {
      setBusinessName(business.businessName);
      setGstin(business.gstin ?? '');
      setDrugLicenseNo(business.drugLicenseNo ?? '');
      setEnabledModules(business.enabledModules);
    }
  }, [business]);

  const toggleModule = (key: OptionalModule) =>
    setEnabledModules((prev) => (prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]));

  const handleSave = async () => {
    if (!business) return;
    setSaving(true);
    try {
      const updated = await businessApi.updateBusiness(business._id, { businessName, gstin, drugLicenseNo, enabledModules });
      setBusiness(updated);
      toast.success('Settings saved');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save settings.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Business profile and enabled feature modules" />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 max-w-2xl space-y-4">
        <h3 className="text-sm font-bold text-slate-800">Business Profile</h3>
        <FormField label="Business Name" required>
          <Input required value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="GSTIN"><Input value={gstin} onChange={(e) => setGstin(e.target.value)} /></FormField>
          <FormField label="Drug License No"><Input value={drugLicenseNo} onChange={(e) => setDrugLicenseNo(e.target.value)} /></FormField>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 max-w-2xl space-y-3">
        <h3 className="text-sm font-bold text-slate-800">Feature Modules</h3>
        <p className="text-xs text-slate-400">Core modules (billing, inventory, customers, purchasing, compliance, reports) are always on.</p>
        <div className="space-y-1.5">
          {OPTIONAL_MODULE_CATALOG.map((mod) => (
            <label key={mod.key} className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input type="checkbox" checked={enabledModules.includes(mod.key)} onChange={() => toggleModule(mod.key)} className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
              <span>
                <span className="block text-xs font-semibold text-slate-700">{mod.label}</span>
                <span className="block text-[10.5px] text-slate-400">{mod.description}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <Button onClick={handleSave} loading={saving}>Save Settings</Button>
    </div>
  );
};

export default Settings;
