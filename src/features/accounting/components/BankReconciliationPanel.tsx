import React, { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, Link2, Link2Off, EyeOff, Loader2, Check } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Field';
import { Badge, type BadgeTone } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as accountingApi from '../api/accounting.api';
import type { BankLineStatus, BankStatementLine, MatchCandidate } from '../api/accounting.api';

const money = (n: number) => `₹${Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });

const STATUS_TONE: Record<BankLineStatus, BadgeTone> = {
  unmatched: 'amber',
  matched: 'emerald',
  ignored: 'slate',
};

/** Candidate-picker modal for manually matching an unmatched statement line to
 *  a ledger journal entry on the same bank account. */
const MatchModal: React.FC<{ line: BankStatementLine; onClose: () => void; onMatched: () => void }> = ({
  line,
  onClose,
  onMatched,
}) => {
  const queryClient = useQueryClient();
  const { data: candidates, isLoading } = useQuery({
    queryKey: ['accounting', 'bank-candidates', line._id],
    queryFn: () => accountingApi.getMatchCandidates(line._id),
  });

  const match = useMutation({
    mutationFn: (entryId: string) => accountingApi.matchBankLine(line._id, entryId),
    onSuccess: () => {
      toast.success('Statement line matched.');
      queryClient.invalidateQueries({ queryKey: ['accounting', 'bank-lines'] });
      onMatched();
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not match the line.')),
  });

  return (
    <Modal title="Match statement line" onClose={onClose} widthClass="max-w-xl">
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold text-slate-700">{line.description || '—'}</span>
          <span className={`font-bold ${line.amount >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
            {line.amount >= 0 ? '+' : '−'}
            {money(line.amount)}
          </span>
        </div>
        <div className="text-xs text-slate-400 mt-0.5">
          {fmtDate(line.date)}
          {line.reference ? ` · Ref ${line.reference}` : ''}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8 text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : !candidates || candidates.length === 0 ? (
        <EmptyState title="No candidates found" message="No ledger entries on this bank account within ±14 days of the line." />
      ) : (
        <div className="space-y-2">
          {candidates.map((c: MatchCandidate) => (
            <button
              key={c.entryId}
              onClick={() => match.mutate(c.entryId)}
              disabled={match.isPending}
              className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-left hover:border-indigo-300 hover:bg-indigo-50/40 disabled:opacity-50"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-700 truncate">{c.narration}</div>
                <div className="text-xs text-slate-400">
                  {c.entryNo} · {fmtDate(c.date)}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-bold text-slate-700">{money(c.amount)}</span>
                <Check className="h-4 w-4 text-indigo-500" />
              </div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
};

export const BankReconciliationPanel: React.FC = () => {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<BankLineStatus>('unmatched');
  const [matching, setMatching] = useState<BankStatementLine | null>(null);

  const { data: lines, isLoading } = useQuery({
    queryKey: ['accounting', 'bank-lines', status],
    queryFn: () => accountingApi.listBankLines({ status }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['accounting', 'bank-lines'] });

  const importMut = useMutation({
    mutationFn: (file: File) => accountingApi.importBankStatement(file),
    onSuccess: (res) => {
      toast.success(`Imported ${res.imported} line(s) — ${res.matched} auto-matched.`);
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not import the statement.')),
  });

  const unmatch = useMutation({
    mutationFn: (id: string) => accountingApi.unmatchBankLine(id),
    onSuccess: () => {
      toast.success('Match removed.');
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not unmatch.')),
  });

  const ignore = useMutation({
    mutationFn: (id: string) => accountingApi.ignoreBankLine(id),
    onSuccess: () => {
      toast.success('Line ignored.');
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not ignore the line.')),
  });

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Bank Reconciliation</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Import a bank statement (CSV/XLSX) and match each line to the Bank ledger. Unambiguous lines auto-match on import.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as BankLineStatus)}
            className="w-auto"
          >
            <option value="unmatched">Unmatched</option>
            <option value="matched">Matched</option>
            <option value="ignored">Ignored</option>
          </Select>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importMut.mutate(file);
              e.target.value = '';
            }}
          />
          <Button icon={Upload} loading={importMut.isPending} onClick={() => fileRef.current?.click()}>
            Import Statement
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Date</th>
                <th className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Description</th>
                <th className="text-right px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-right px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    <Loader2 className="h-5 w-5 animate-spin inline" />
                  </td>
                </tr>
              ) : !lines || lines.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10">
                    <EmptyState
                      title={`No ${status} lines`}
                      message={status === 'unmatched' ? 'Import a bank statement to get started.' : `No ${status} statement lines.`}
                    />
                  </td>
                </tr>
              ) : (
                lines.map((line) => (
                  <tr key={line._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{fmtDate(line.date)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-700">{line.description || '—'}</div>
                      {line.reference && <div className="text-xs text-slate-400">Ref {line.reference}</div>}
                      {line.status === 'matched' && line.matchedNarration && (
                        <div className="text-xs text-emerald-600 mt-0.5">→ {line.matchedNarration}</div>
                      )}
                    </td>
                    <td className={`px-4 py-3 text-right font-bold whitespace-nowrap ${line.amount >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {line.amount >= 0 ? '+' : '−'}
                      {money(line.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[line.status]}>{line.status}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {line.status === 'unmatched' && (
                          <>
                            <Button variant="secondary" size="sm" icon={Link2} onClick={() => setMatching(line)}>
                              Match
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={EyeOff}
                              onClick={() => ignore.mutate(line._id)}
                              loading={ignore.isPending && ignore.variables === line._id}
                            >
                              Ignore
                            </Button>
                          </>
                        )}
                        {line.status === 'matched' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Link2Off}
                            onClick={() => unmatch.mutate(line._id)}
                            loading={unmatch.isPending && unmatch.variables === line._id}
                          >
                            Unmatch
                          </Button>
                        )}
                        {line.status === 'ignored' && <span className="text-xs text-slate-400">—</span>}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {matching && <MatchModal line={matching} onClose={() => setMatching(null)} onMatched={() => setMatching(null)} />}
    </div>
  );
};

export default BankReconciliationPanel;
