import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import * as businessApi from '@/features/business/api/business.api';
import { businessQueryOptions } from './BusinessInformation';

const clean = (v: string) => (v.trim() ? v.trim() : undefined);

export const BankAccounts: React.FC = () => {
  const setBusiness = useSessionStore((s) => s.setBusiness);
  const queryClient = useQueryClient();
  const { data: business, isLoading } = useQuery(businessQueryOptions);

  const [form, setForm] = useState({ bankName: '', accountHolderName: '', accountNumber: '', ifscCode: '', upiId: '' });

  useEffect(() => {
    if (!business) return;
    setForm({
      bankName: business.bankDetails?.bankName ?? '',
      accountHolderName: business.bankDetails?.accountHolderName ?? '',
      accountNumber: business.bankDetails?.accountNumber ?? '',
      ifscCode: business.bankDetails?.ifscCode ?? '',
      upiId: business.bankDetails?.upiId ?? '',
    });
  }, [business]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!business) throw new Error('No business loaded.');
      return businessApi.updateBusiness(business._id, {
        bankDetails: {
          bankName: clean(form.bankName),
          accountHolderName: clean(form.accountHolderName),
          accountNumber: clean(form.accountNumber),
          ifscCode: clean(form.ifscCode)?.toUpperCase(),
          upiId: clean(form.upiId),
        },
      });
    },
    onSuccess: (updated) => {
      setBusiness(updated);
      queryClient.invalidateQueries({ queryKey: ['my-business'] });
      toast.success('Bank details saved.');
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not save bank details.')),
  });

  if (isLoading && !business) return <div className="text-sm text-slate-400 py-10 text-center">Loading…</div>;

  return (
    <div className="space-y-5">
      <PageHeader title="Bank Accounts" subtitle="Bank details & UPI for customer settlements and invoice payment info" />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 max-w-2xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField label="Bank Name">
            <Input value={form.bankName} onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))} placeholder="e.g. HDFC Bank" />
          </FormField>
          <FormField label="Account Holder Name">
            <Input value={form.accountHolderName} onChange={(e) => setForm((f) => ({ ...f, accountHolderName: e.target.value }))} />
          </FormField>
          <FormField label="Account Number">
            <Input value={form.accountNumber} onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))} inputMode="numeric" />
          </FormField>
          <FormField label="IFSC Code">
            <Input
              value={form.ifscCode}
              onChange={(e) => setForm((f) => ({ ...f, ifscCode: e.target.value.toUpperCase() }))}
              placeholder="HDFC0001234"
              className="uppercase"
            />
          </FormField>
          <FormField label="UPI ID">
            <Input value={form.upiId} onChange={(e) => setForm((f) => ({ ...f, upiId: e.target.value }))} placeholder="business@upi" />
          </FormField>
        </div>
      </div>

      <Button icon={Save} onClick={() => saveMutation.mutate()} loading={saveMutation.isPending}>Save Changes</Button>
    </div>
  );
};

export default BankAccounts;
