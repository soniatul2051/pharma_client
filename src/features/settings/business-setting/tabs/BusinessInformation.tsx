import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { OPTIONAL_MODULE_CATALOG, type OptionalModule } from '@/shared/types';
import * as businessApi from '@/features/business/api/business.api';

// Single source of truth for the business-detail query — lets other tabs
// (BankAccounts, Verification) invalidate the exact same cache entry.
export const businessQueryOptions = { queryKey: ['my-business'], queryFn: businessApi.getMyBusiness };

const clean = (v: string) => (v.trim() ? v.trim() : undefined);

export const BusinessInformation: React.FC = () => {
  const setBusiness = useSessionStore((s) => s.setBusiness);
  const queryClient = useQueryClient();
  const { data: business, isLoading } = useQuery(businessQueryOptions);

  const [form, setForm] = useState({
    businessName: '', gstin: '', gstRegistrationExpiry: '', drugLicenseNo: '', drugLicenseExpiry: '', phone: '', email: '',
    addressLine: '', city: '', state: '', stateCode: '', pinCode: '', country: 'India', idleTimeoutMinutes: '30',
  });
  const [enabledModules, setEnabledModules] = useState<OptionalModule[]>([]);

  useEffect(() => {
    if (!business) return;
    setForm({
      businessName: business.businessName ?? '',
      gstin: business.gstin ?? '',
      gstRegistrationExpiry: business.gstRegistrationExpiry ? business.gstRegistrationExpiry.slice(0, 10) : '',
      drugLicenseNo: business.drugLicenseNo ?? '',
      drugLicenseExpiry: business.drugLicenseExpiry ? business.drugLicenseExpiry.slice(0, 10) : '',
      phone: business.phone ?? '',
      email: business.email ?? '',
      addressLine: business.address?.addressLine ?? '',
      city: business.address?.city ?? '',
      state: business.address?.state ?? '',
      stateCode: business.address?.stateCode ?? '',
      pinCode: business.address?.pinCode ?? '',
      country: business.address?.country ?? 'India',
      idleTimeoutMinutes: String(business.idleTimeoutMinutes ?? 30),
    });
    setEnabledModules(business.enabledModules ?? []);
  }, [business]);

  const toggleModule = (key: OptionalModule) =>
    setEnabledModules((prev) => (prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]));

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!business) throw new Error('No business loaded.');
      return businessApi.updateBusiness(business._id, {
        businessName: form.businessName,
        gstin: clean(form.gstin),
        gstRegistrationExpiry: form.gstRegistrationExpiry || undefined,
        drugLicenseNo: clean(form.drugLicenseNo),
        // class-validator's @IsOptional() doesn't skip '' — convert to undefined here.
        drugLicenseExpiry: form.drugLicenseExpiry || undefined,
        phone: clean(form.phone),
        email: clean(form.email),
        address: {
          addressLine: clean(form.addressLine),
          city: clean(form.city),
          state: clean(form.state),
          stateCode: clean(form.stateCode),
          pinCode: clean(form.pinCode),
          country: clean(form.country),
        },
        enabledModules,
        idleTimeoutMinutes: Number(form.idleTimeoutMinutes) || 0,
      });
    },
    onSuccess: (updated) => {
      setBusiness(updated);
      queryClient.invalidateQueries({ queryKey: ['my-business'] });
      toast.success('Business details saved.');
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not save business details.')),
  });

  if (isLoading && !business) return <div className="text-sm text-slate-400 py-10 text-center">Loading…</div>;

  return (
    <div className="space-y-5">
      <PageHeader title="Company Info" subtitle="Business profile, address & enabled feature modules" />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-800">Business Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField label="Business Name" required>
            <Input required value={form.businessName} onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))} />
          </FormField>
          <FormField label="GSTIN">
            <Input value={form.gstin} onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))} placeholder="22AAAAA0000A1Z5" />
          </FormField>
          <FormField label="GST Registration Expiry">
            <Input type="date" value={form.gstRegistrationExpiry} onChange={(e) => setForm((f) => ({ ...f, gstRegistrationExpiry: e.target.value }))} />
          </FormField>
          <FormField label="Drug License No">
            <Input value={form.drugLicenseNo} onChange={(e) => setForm((f) => ({ ...f, drugLicenseNo: e.target.value }))} />
          </FormField>
          <FormField label="Drug License Expiry">
            <Input type="date" value={form.drugLicenseExpiry} onChange={(e) => setForm((f) => ({ ...f, drugLicenseExpiry: e.target.value }))} />
          </FormField>
          <FormField label="Phone">
            <Input type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
          </FormField>
          <FormField label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          </FormField>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-800">Business Address</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <FormField label="Street Address">
              <Input value={form.addressLine} onChange={(e) => setForm((f) => ({ ...f, addressLine: e.target.value }))} placeholder="Building, street, area" />
            </FormField>
          </div>
          <FormField label="City">
            <Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
          </FormField>
          <FormField label="State">
            <Input value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} />
          </FormField>
          <FormField label="State Code" hint="2-digit GST state code">
            <Input value={form.stateCode} onChange={(e) => setForm((f) => ({ ...f, stateCode: e.target.value }))} placeholder="e.g. 09" />
          </FormField>
          <FormField label="Pincode">
            <Input value={form.pinCode} onChange={(e) => setForm((f) => ({ ...f, pinCode: e.target.value }))} inputMode="numeric" />
          </FormField>
          <FormField label="Country">
            <Input value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} />
          </FormField>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-800">Security</h3>
        <FormField label="Idle Session Timeout (minutes)" hint="Auto-logs out an inactive user after this many minutes. Set to 0 to disable.">
          <Input type="number" min={0} value={form.idleTimeoutMinutes} onChange={(e) => setForm((f) => ({ ...f, idleTimeoutMinutes: e.target.value }))} className="max-w-[160px]" />
        </FormField>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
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

      <Button icon={Save} onClick={() => saveMutation.mutate()} loading={saveMutation.isPending}>Save Changes</Button>
    </div>
  );
};

export default BusinessInformation;
