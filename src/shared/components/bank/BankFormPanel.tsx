import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { BankAccountType, type BankAccount } from '@/shared/types';
import type { BankAccountInput } from '@/features/settings/api/bank.api';

interface Props {
  editing?: BankAccount | null;
  onClose: () => void;
  onSave: (values: BankAccountInput) => void;
  saving: boolean;
  error?: string;
}

export const BankFormPanel: React.FC<Props> = ({ editing, onClose, onSave, saving, error }) => {
  const isEdit = !!editing;
  const [accountHolderName, setAccountHolderName] = useState(editing?.accountHolderName ?? '');
  const [bankName, setBankName] = useState(editing?.bankName ?? '');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountType, setAccountType] = useState<BankAccountType | ''>(editing?.accountType ?? '');
  const [ifscCode, setIfscCode] = useState(editing?.ifscCode ?? '');
  const [upiId, setUpiId] = useState(editing?.upiId ?? '');
  const [isPrimary, setIsPrimary] = useState(editing?.isPrimary ?? false);
  const [accountNumberErr, setAccountNumberErr] = useState('');
  const [ifscErr, setIfscErr] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numErr = accountNumber && !/^\d{9,18}$/.test(accountNumber) ? 'Must be 9–18 digits' : '';
    const ifscNorm = ifscCode.toUpperCase().trim();
    const ifscValidationErr = ifscNorm && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscNorm) ? 'Invalid IFSC code (e.g. HDFC0001234)' : '';
    setAccountNumberErr(numErr);
    setIfscErr(ifscValidationErr);
    if (numErr || ifscValidationErr) return;

    onSave({
      accountHolderName: accountHolderName.trim() || undefined,
      bankName: bankName.trim() || undefined,
      accountNumber: accountNumber.trim() || undefined,
      accountType: accountType || undefined,
      ifscCode: ifscNorm || undefined,
      upiId: upiId.trim() || undefined,
      isPrimary,
    });
  };

  return (
    <Drawer
      title={isEdit ? 'Edit Bank Account' : 'Add Bank Account'}
      subtitle={isEdit ? 'Update account details' : 'Add a new payment bank account'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{isEdit ? 'Save Changes' : 'Add Account'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Account Holder Name">
          <Input value={accountHolderName} onChange={(e) => setAccountHolderName(e.target.value)} placeholder="e.g. Rajesh Kumar" />
        </FormField>

        <FormField label="Bank Name">
          <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g. HDFC Bank" />
        </FormField>

        <FormField label="Account Number" hint={isEdit ? 'Leave blank to keep existing' : undefined}>
          <Input
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="Enter account number"
            inputMode="numeric"
          />
          {accountNumberErr && <p className="text-[10px] text-rose-500 mt-1">{accountNumberErr}</p>}
        </FormField>

        <FormField label="Account Type">
          <Select value={accountType} onChange={(e) => setAccountType(e.target.value as BankAccountType | '')}>
            <option value="">Select type…</option>
            <option value={BankAccountType.SAVINGS}>Savings</option>
            <option value={BankAccountType.CURRENT}>Current</option>
          </Select>
        </FormField>

        <FormField label="IFSC Code">
          <Input value={ifscCode} onChange={(e) => setIfscCode(e.target.value.toUpperCase())} placeholder="e.g. HDFC0001234" className="uppercase" />
          {ifscErr && <p className="text-[10px] text-rose-500 mt-1">{ifscErr}</p>}
        </FormField>

        <FormField label="UPI ID" hint="Optional">
          <Input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="e.g. supplier@okaxis" />
        </FormField>

        <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-slate-700">Set as Primary</p>
            <p className="text-[10.5px] text-slate-400">Use this account for payments by default</p>
          </div>
          <button
            type="button"
            onClick={() => setIsPrimary((p) => !p)}
            className={`relative h-6 w-11 rounded-full shrink-0 transition-colors ${isPrimary ? 'bg-indigo-600' : 'bg-slate-300'}`}
          >
            <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${isPrimary ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </label>
      </form>
    </Drawer>
  );
};

export default BankFormPanel;
