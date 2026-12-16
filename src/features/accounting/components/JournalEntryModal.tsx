import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { today } from '@/shared/lib/dates';
import * as accountingApi from '../api/accounting.api';
import type { Account } from '../api/accounting.api';

interface LineRow {
  accountCode: string;
  debit: string;
  credit: string;
}

const blankLine = (): LineRow => ({ accountCode: '', debit: '', credit: '' });
const num = (s: string) => {
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Posts a manual double-entry journal entry (sourceType = manual) against the
 * existing POST /accounting/journal-entries endpoint, which enforces a balanced
 * Dr = Cr with at least two non-zero lines. The modal mirrors that rule in the
 * UI so an unbalanced entry can never be submitted.
 */
export const JournalEntryModal: React.FC<{
  accounts: Account[];
  onClose: () => void;
  onPosted: () => void;
}> = ({ accounts, onClose, onPosted }) => {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(today());
  const [narration, setNarration] = useState('');
  const [lines, setLines] = useState<LineRow[]>([blankLine(), blankLine()]);

  const sortedAccounts = useMemo(
    () => [...accounts].filter((a) => a.isActive).sort((a, b) => a.code.localeCompare(b.code)),
    [accounts],
  );

  const totalDebit = round2(lines.reduce((s, l) => s + num(l.debit), 0));
  const totalCredit = round2(lines.reduce((s, l) => s + num(l.credit), 0));
  const balanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.01;

  const update = (i: number, patch: Partial<LineRow>) =>
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));

  const post = useMutation({
    mutationFn: () =>
      accountingApi.createJournalEntry({
        date,
        narration: narration.trim(),
        lines: lines
          .filter((l) => l.accountCode && (num(l.debit) > 0 || num(l.credit) > 0))
          .map((l) => ({ accountCode: l.accountCode, debit: num(l.debit), credit: num(l.credit) })),
      }),
    onSuccess: (entry) => {
      toast.success(`Journal entry ${entry.entryNo} posted.`);
      queryClient.invalidateQueries({ queryKey: ['accounting'] });
      onPosted();
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not post the journal entry.')),
  });

  const handleSubmit = () => {
    if (!narration.trim()) return toast.error('Please enter a narration.');
    const usable = lines.filter((l) => l.accountCode && (num(l.debit) > 0 || num(l.credit) > 0));
    if (usable.length < 2) return toast.error('A journal entry needs at least two lines.');
    if (!balanced) return toast.error('Total debit must equal total credit.');
    post.mutate();
  };

  return (
    <Modal
      title="New Journal Entry"
      onClose={onClose}
      widthClass="max-w-2xl"
      footer={
        <>
          <div className="mr-auto text-xs font-semibold">
            <span className={balanced ? 'text-emerald-600' : 'text-rose-500'}>
              Dr ₹{totalDebit.toLocaleString('en-IN', { minimumFractionDigits: 2 })} · Cr ₹
              {totalCredit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            {!balanced && <span className="text-slate-400"> — must balance</span>}
          </div>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={post.isPending} disabled={!balanced}>
            Post Entry
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Date" required>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} max={today()} />
          </FormField>
        </div>
        <FormField label="Narration" required>
          <Textarea
            rows={2}
            value={narration}
            placeholder="e.g. Cash deposited into bank"
            onChange={(e) => setNarration(e.target.value)}
          />
        </FormField>

        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_7rem_7rem_2rem] gap-2 px-1">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Account</span>
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider text-right">Debit</span>
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider text-right">Credit</span>
            <span />
          </div>
          {lines.map((line, i) => (
            <div key={i} className="grid grid-cols-[1fr_7rem_7rem_2rem] gap-2 items-center">
              <Select value={line.accountCode} onChange={(e) => update(i, { accountCode: e.target.value })}>
                <option value="">Select account…</option>
                {sortedAccounts.map((a) => (
                  <option key={a._id} value={a.code}>
                    {a.code} — {a.name}
                  </option>
                ))}
              </Select>
              <Input
                type="number"
                min={0}
                step="0.01"
                className="text-right"
                value={line.debit}
                onChange={(e) => update(i, { debit: e.target.value, credit: '' })}
              />
              <Input
                type="number"
                min={0}
                step="0.01"
                className="text-right"
                value={line.credit}
                onChange={(e) => update(i, { credit: e.target.value, debit: '' })}
              />
              <button
                type="button"
                onClick={() => setLines((prev) => (prev.length > 2 ? prev.filter((_, idx) => idx !== i) : prev))}
                disabled={lines.length <= 2}
                className="text-slate-400 hover:text-rose-500 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Remove line"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <Button variant="ghost" size="sm" icon={Plus} onClick={() => setLines((prev) => [...prev, blankLine()])}>
            Add line
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default JournalEntryModal;
