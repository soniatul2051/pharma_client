import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowDownCircle, ArrowUpCircle, ArrowLeftRight, Flag } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { today } from '@/shared/lib/dates';
import * as accountingApi from '../api/accounting.api';
import type { Account, NewJournalLine } from '../api/accounting.api';

type VoucherType = 'receipt' | 'payment' | 'contra' | 'opening';

const EQUITY_CODE = '3000'; // Owner's Capital / Equity — the opening-balance counter account.
const CASH_CODE = '1000';
const BANK_CODE = '1010';

const TYPES: { key: VoucherType; label: string; icon: typeof ArrowDownCircle; hint: string }[] = [
  { key: 'receipt', label: 'Receipt', icon: ArrowDownCircle, hint: 'Money received into cash/bank from any account (income, loan, capital…).' },
  { key: 'payment', label: 'Payment', icon: ArrowUpCircle, hint: 'Money paid out of cash/bank to any account (expense, payable…).' },
  { key: 'contra', label: 'Contra', icon: ArrowLeftRight, hint: 'Move money between cash and bank (deposit/withdrawal).' },
  { key: 'opening', label: 'Opening Balance', icon: Flag, hint: 'Seed an account’s opening balance against owner’s equity.' },
];

const num = (s: string) => {
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * Convenience voucher forms. Each one is a guided two-line journal entry posted
 * through the existing POST /accounting/journal-entries endpoint (balanced Dr=Cr
 * enforced server-side) — no new backend surface. Narrations are prefixed so the
 * day book reads like a voucher register.
 */
export const VoucherModal: React.FC<{
  accounts: Account[];
  onClose: () => void;
  onPosted: () => void;
}> = ({ accounts, onClose, onPosted }) => {
  const queryClient = useQueryClient();
  const [type, setType] = useState<VoucherType>('receipt');
  const [date, setDate] = useState(today());
  const [amount, setAmount] = useState('');
  const [narration, setNarration] = useState('');
  // accA = debit side, accB = credit side (for receipt/payment/contra).
  const [accA, setAccA] = useState(CASH_CODE);
  const [accB, setAccB] = useState('');
  const [openingAccount, setOpeningAccount] = useState('');

  const sortedAccounts = useMemo(
    () => [...accounts].filter((a) => a.isActive).sort((a, b) => a.code.localeCompare(b.code)),
    [accounts],
  );
  const openingOptions = useMemo(() => sortedAccounts.filter((a) => a.code !== EQUITY_CODE), [sortedAccounts]);

  const switchType = (t: VoucherType) => {
    setType(t);
    setAccB('');
    setOpeningAccount('');
    if (t === 'receipt') setAccA(CASH_CODE);
    else if (t === 'payment') {
      setAccA('');
      setAccB(CASH_CODE);
    } else if (t === 'contra') {
      setAccA(BANK_CODE);
      setAccB(CASH_CODE);
    }
  };

  const openingAcct = accounts.find((a) => a.code === openingAccount);
  const openingDebitNormal = openingAcct ? openingAcct.type === 'asset' || openingAcct.type === 'expense' : true;

  const buildLines = (): NewJournalLine[] => {
    const amt = num(amount);
    if (type === 'opening') {
      return openingDebitNormal
        ? [{ accountCode: openingAccount, debit: amt }, { accountCode: EQUITY_CODE, credit: amt }]
        : [{ accountCode: openingAccount, credit: amt }, { accountCode: EQUITY_CODE, debit: amt }];
    }
    return [{ accountCode: accA, debit: amt }, { accountCode: accB, credit: amt }];
  };

  const post = useMutation({
    mutationFn: () => {
      const label = TYPES.find((t) => t.key === type)!.label;
      return accountingApi.createJournalEntry({
        date,
        narration: narration.trim() || `${label} voucher`,
        lines: buildLines(),
      });
    },
    onSuccess: (entry) => {
      toast.success(`${TYPES.find((t) => t.key === type)!.label} voucher posted (${entry.entryNo}).`);
      queryClient.invalidateQueries({ queryKey: ['accounting'] });
      onPosted();
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not post the voucher.')),
  });

  const handleSubmit = () => {
    if (num(amount) <= 0) return toast.error('Enter an amount greater than zero.');
    if (type === 'opening') {
      if (!openingAccount) return toast.error('Select an account.');
    } else {
      if (!accA || !accB) return toast.error('Select both accounts.');
      if (accA === accB) return toast.error('The two accounts must be different.');
    }
    post.mutate();
  };

  const active = TYPES.find((t) => t.key === type)!;
  const accountSelect = (value: string, onChange: (v: string) => void, options = sortedAccounts) => (
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select account…</option>
      {options.map((a) => (
        <option key={a._id} value={a.code}>
          {a.code} — {a.name}
        </option>
      ))}
    </Select>
  );

  const labelA = type === 'receipt' ? 'Deposit Into' : type === 'payment' ? 'Pay To' : 'Transfer To';
  const labelB = type === 'receipt' ? 'Received From' : type === 'payment' ? 'Paid From' : 'Transfer From';

  return (
    <Modal
      title="New Voucher"
      onClose={onClose}
      widthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={post.isPending}>
            Post Voucher
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {TYPES.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => switchType(key)}
              className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition-colors ${
                type === key
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400">{active.hint}</p>

        {type === 'opening' ? (
          <FormField label="Account" required>
            {accountSelect(openingAccount, setOpeningAccount, openingOptions)}
          </FormField>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label={labelA} required>
              {accountSelect(accA, setAccA)}
            </FormField>
            <FormField label={labelB} required>
              {accountSelect(accB, setAccB)}
            </FormField>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Amount (₹)" required>
            <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </FormField>
          <FormField label="Date" required>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} max={today()} />
          </FormField>
        </div>

        <FormField label="Narration">
          <Textarea
            rows={2}
            value={narration}
            placeholder={`${active.label} voucher`}
            onChange={(e) => setNarration(e.target.value)}
          />
        </FormField>

        {type === 'opening' && openingAccount && (
          <p className="text-[11px] text-slate-400">
            Posts {openingDebitNormal ? 'Dr' : 'Cr'} {openingAccount} and {openingDebitNormal ? 'Cr' : 'Dr'} Owner’s Equity
            ({EQUITY_CODE}).
          </p>
        )}
      </div>
    </Modal>
  );
};

export default VoucherModal;
