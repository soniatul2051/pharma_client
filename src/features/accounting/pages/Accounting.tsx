import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Scale,
  Landmark,
  Building2,
  AlertTriangle,
  Plus,
  Download,
  Loader2,
  RefreshCw,
  CheckCircle2,
  ReceiptText,
} from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { Badge, type BadgeTone } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Modal } from '@/shared/ui/Modal';
import { downloadBlob } from '@/shared/ui/ExportMenu';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { firstOfMonth, today, endOfDayISO } from '@/shared/lib/dates';
import * as accountingApi from '../api/accounting.api';
import type { AccountType, FailedTransaction, TrialBalanceRow } from '../api/accounting.api';
import { JournalEntryModal } from '../components/JournalEntryModal';
import { VoucherModal } from '../components/VoucherModal';
import { BankReconciliationPanel } from '../components/BankReconciliationPanel';

const money = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });

const TYPE_TONE: Record<AccountType, BadgeTone> = {
  asset: 'sky',
  liability: 'amber',
  equity: 'purple',
  income: 'emerald',
  expense: 'rose',
};

type Tab = 'journals' | 'trial-balance' | 'balance-sheet' | 'bank-rec' | 'failed';

const TABS: { key: Tab; label: string; icon: typeof BookOpen }[] = [
  { key: 'journals', label: 'Journals / Day Book', icon: BookOpen },
  { key: 'trial-balance', label: 'Trial Balance', icon: Scale },
  { key: 'balance-sheet', label: 'Balance Sheet', icon: Building2 },
  { key: 'bank-rec', label: 'Bank Reconciliation', icon: Landmark },
  { key: 'failed', label: 'Failed Transactions', icon: AlertTriangle },
];

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const Accounting: React.FC = () => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('journals');

  // Range for day book; single "as of" date for trial balance / balance sheet.
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());
  const [appliedRange, setAppliedRange] = useState({ from: firstOfMonth(), to: today() });
  const [asOf, setAsOf] = useState(today());
  const [appliedAsOf, setAppliedAsOf] = useState(today());

  const [showNewEntry, setShowNewEntry] = useState(false);
  const [showVoucher, setShowVoucher] = useState(false);

  const { data: accounts } = useQuery({ queryKey: ['accounting', 'accounts'], queryFn: accountingApi.listAccounts });

  const { data: dayBook, isLoading: dayBookLoading } = useQuery({
    queryKey: ['accounting', 'day-book', appliedRange],
    queryFn: () => accountingApi.getDayBook({ from: appliedRange.from, to: endOfDayISO(appliedRange.to) }),
    enabled: tab === 'journals',
  });

  const { data: trialBalance, isLoading: tbLoading } = useQuery({
    queryKey: ['accounting', 'trial-balance', appliedAsOf],
    queryFn: () => accountingApi.getTrialBalance(endOfDayISO(appliedAsOf)),
    enabled: tab === 'trial-balance',
  });

  const { data: balanceSheet, isLoading: bsLoading } = useQuery({
    queryKey: ['accounting', 'balance-sheet', appliedAsOf],
    queryFn: () => accountingApi.getBalanceSheet(endOfDayISO(appliedAsOf)),
    enabled: tab === 'balance-sheet',
  });

  const showsRange = tab === 'journals';
  const showsAsOf = tab === 'trial-balance' || tab === 'balance-sheet';

  const exportTrialBalance = () => {
    if (!trialBalance) return;
    const rows: (string | number)[][] = [
      ['Code', 'Account', 'Type', 'Debit', 'Credit', 'Balance'],
      ...trialBalance.map((r) => [r.code, r.name, r.type, r.debitTotal, r.creditTotal, r.balance]),
    ];
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `trial-balance-${appliedAsOf}.csv`);
  };

  const tbTotals = (trialBalance ?? []).reduce(
    (acc, r) => ({ debit: acc.debit + r.debitTotal, credit: acc.credit + r.creditTotal }),
    { debit: 0, credit: 0 },
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Accounting"
        subtitle="Double-entry ledger — journals, trial balance, balance sheet and bank reconciliation"
        actions={
          tab === 'journals' ? (
            <>
              <Button variant="secondary" icon={ReceiptText} onClick={() => setShowVoucher(true)}>
                New Voucher
              </Button>
              <Button icon={Plus} onClick={() => setShowNewEntry(true)}>
                New Journal Entry
              </Button>
            </>
          ) : tab === 'trial-balance' ? (
            <Button variant="secondary" icon={Download} onClick={exportTrialBalance} disabled={!trialBalance}>
              Export CSV
            </Button>
          ) : undefined
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200 flex-wrap">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
              tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {(showsRange || showsAsOf) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-end gap-3">
          {showsRange && (
            <>
              <FormField label="From">
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </FormField>
              <FormField label="To">
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </FormField>
              <Button size="sm" onClick={() => setAppliedRange({ from, to })}>
                Apply
              </Button>
            </>
          )}
          {showsAsOf && (
            <>
              <FormField label="As of">
                <Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} max={today()} />
              </FormField>
              <Button size="sm" onClick={() => setAppliedAsOf(asOf)}>
                Apply
              </Button>
            </>
          )}
        </div>
      )}

      {/* ── Journals / Day Book ─────────────────────────────────────────── */}
      {tab === 'journals' &&
        (dayBookLoading ? (
          <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
        ) : !dayBook || dayBook.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <EmptyState
              icon={BookOpen}
              title="No journal entries"
              message="No ledger entries in this date range. Sales, purchases, payments and expenses auto-post here — or add a manual entry."
            />
          </div>
        ) : (
          <div className="space-y-3">
            {dayBook.map((entry) => (
              <div key={entry._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 bg-slate-50/60">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-700">{entry.entryNo}</span>
                    <span className="text-xs text-slate-400">{fmtDate(entry.date)}</span>
                    <Badge tone="slate">{entry.sourceType.replace(/_/g, ' ')}</Badge>
                    {entry.isManual && <Badge tone="indigo">manual</Badge>}
                  </div>
                  <span className="text-xs font-semibold text-slate-500">{money(entry.totalDebit)}</span>
                </div>
                <div className="px-4 py-2 text-sm text-slate-600">{entry.narration}</div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-slate-50">
                      {entry.lines.map((l, i) => (
                        <tr key={i}>
                          <td className="px-4 py-1.5 text-slate-600">
                            <span className="text-slate-400 mr-1.5">{l.accountCode}</span>
                            {l.accountName}
                          </td>
                          <td className="px-4 py-1.5 text-right text-slate-700 w-32">{l.debit > 0 ? money(l.debit) : ''}</td>
                          <td className="px-4 py-1.5 text-right text-slate-700 w-32">{l.credit > 0 ? money(l.credit) : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* ── Trial Balance ───────────────────────────────────────────────── */}
      {tab === 'trial-balance' &&
        (tbLoading ? (
          <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
        ) : (
          <TrialBalanceTable rows={trialBalance ?? []} totals={tbTotals} />
        ))}

      {/* ── Balance Sheet ───────────────────────────────────────────────── */}
      {tab === 'balance-sheet' &&
        (bsLoading || !balanceSheet ? (
          <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
        ) : (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center gap-2 ${
                balanceSheet.balanced
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                  : 'bg-rose-50 border-rose-100 text-rose-700'
              }`}
            >
              {balanceSheet.balanced ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {balanceSheet.balanced
                ? 'Balanced — Assets = Liabilities + Equity'
                : `Out of balance by ${money(balanceSheet.difference)}`}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <BsColumn title="Assets" rows={balanceSheet.assets} total={balanceSheet.totals.totalAssets} totalLabel="Total Assets" />
              <div className="space-y-4">
                <BsColumn
                  title="Liabilities"
                  rows={balanceSheet.liabilities}
                  total={balanceSheet.totals.totalLiabilities}
                  totalLabel="Total Liabilities"
                />
                <BsColumn
                  title="Equity"
                  rows={balanceSheet.equity}
                  total={balanceSheet.totals.totalEquity}
                  totalLabel="Total Equity"
                  note={`Includes net income ${money(balanceSheet.totals.netIncome)}`}
                />
              </div>
            </div>
          </div>
        ))}

      {/* ── Bank Reconciliation ─────────────────────────────────────────── */}
      {tab === 'bank-rec' && <BankReconciliationPanel />}

      {/* ── Failed Transactions ─────────────────────────────────────────── */}
      {tab === 'failed' && <FailedTransactionsPanel />}

      {showNewEntry && (
        <JournalEntryModal
          accounts={accounts ?? []}
          onClose={() => setShowNewEntry(false)}
          onPosted={() => queryClient.invalidateQueries({ queryKey: ['accounting', 'day-book'] })}
        />
      )}

      {showVoucher && (
        <VoucherModal
          accounts={accounts ?? []}
          onClose={() => setShowVoucher(false)}
          onPosted={() => queryClient.invalidateQueries({ queryKey: ['accounting', 'day-book'] })}
        />
      )}
    </div>
  );
};

const thClass = 'px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider';

const TrialBalanceTable: React.FC<{ rows: TrialBalanceRow[]; totals: { debit: number; credit: number } }> = ({ rows, totals }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            <th className={`${thClass} text-left`}>Code</th>
            <th className={`${thClass} text-left`}>Account</th>
            <th className={`${thClass} text-left`}>Type</th>
            <th className={`${thClass} text-right`}>Debit</th>
            <th className={`${thClass} text-right`}>Credit</th>
            <th className={`${thClass} text-right`}>Balance</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-10">
                <EmptyState icon={Scale} title="No ledger activity" message="No accounts carry a balance as of this date." />
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.accountId} className="hover:bg-slate-50/60">
                <td className="px-4 py-2.5 text-slate-400">{r.code}</td>
                <td className="px-4 py-2.5 font-medium text-slate-700">{r.name}</td>
                <td className="px-4 py-2.5">
                  <Badge tone={TYPE_TONE[r.type]}>{r.type}</Badge>
                </td>
                <td className="px-4 py-2.5 text-right text-slate-600">{r.debitTotal ? money(r.debitTotal) : '—'}</td>
                <td className="px-4 py-2.5 text-right text-slate-600">{r.creditTotal ? money(r.creditTotal) : '—'}</td>
                <td className="px-4 py-2.5 text-right font-semibold text-slate-800">{money(r.balance)}</td>
              </tr>
            ))
          )}
        </tbody>
        {rows.length > 0 && (
          <tfoot>
            <tr className="bg-slate-50 border-t-2 border-slate-200 font-bold text-slate-800">
              <td className="px-4 py-3" colSpan={3}>
                Total
              </td>
              <td className="px-4 py-3 text-right">{money(totals.debit)}</td>
              <td className="px-4 py-3 text-right">{money(totals.credit)}</td>
              <td className="px-4 py-3 text-right">
                {Math.abs(totals.debit - totals.credit) < 0.05 ? (
                  <Badge tone="emerald">balanced</Badge>
                ) : (
                  <Badge tone="rose">off by {money(Math.abs(totals.debit - totals.credit))}</Badge>
                )}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  </div>
);

const BsColumn: React.FC<{
  title: string;
  rows: TrialBalanceRow[];
  total: number;
  totalLabel: string;
  note?: string;
}> = ({ title, rows, total, totalLabel, note }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60">
      <h3 className="text-sm font-bold text-slate-800">{title}</h3>
    </div>
    <div className="divide-y divide-slate-50">
      {rows.length === 0 ? (
        <p className="px-4 py-4 text-xs text-slate-400">No {title.toLowerCase()} accounts with a balance.</p>
      ) : (
        rows.map((r) => (
          <div key={r.accountId} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
            <span className="text-slate-600">
              <span className="text-slate-400 mr-1.5">{r.code}</span>
              {r.name}
            </span>
            <span className="font-medium text-slate-700 whitespace-nowrap">{money(r.balance)}</span>
          </div>
        ))
      )}
    </div>
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-800">
      <span>{totalLabel}</span>
      <span>{money(total)}</span>
    </div>
    {note && <p className="px-4 pb-3 text-[11px] text-slate-400">{note}</p>}
  </div>
);

// ── Failed transactions (dead letter) ──────────────────────────────────────
const FailedTransactionsPanel: React.FC = () => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<'unresolved' | 'replayed' | 'dismissed' | 'all'>('unresolved');
  const [page, setPage] = useState(1);
  const [dismissing, setDismissing] = useState<FailedTransaction | null>(null);
  const [note, setNote] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['accounting', 'failed-tx', status, page],
    queryFn: () => accountingApi.listFailedTransactions({ status, page, limit: 20 }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['accounting', 'failed-tx'] });

  const replay = useMutation({
    mutationFn: (id: string) => accountingApi.replayFailedTransaction(id),
    onSuccess: () => {
      toast.success('Transaction re-queued for posting.');
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not replay the transaction.')),
  });

  const dismiss = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => accountingApi.dismissFailedTransaction(id, reason),
    onSuccess: () => {
      toast.success('Transaction dismissed.');
      setDismissing(null);
      setNote('');
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not dismiss the transaction.')),
  });

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Failed Transactions</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Money movements whose journal entry could not post after retries. Fix the cause (usually a missing account), then
            replay.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data && data.openCount > 0 && <Badge tone="rose">{data.openCount} open</Badge>}
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as typeof status);
              setPage(1);
            }}
            className="w-auto"
          >
            <option value="unresolved">Unresolved</option>
            <option value="replayed">Replayed</option>
            <option value="dismissed">Dismissed</option>
            <option value="all">All</option>
          </Select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className={`${thClass} text-left`}>When</th>
                <th className={`${thClass} text-left`}>Event</th>
                <th className={`${thClass} text-left`}>Reason</th>
                <th className={`${thClass} text-right`}>Amount</th>
                <th className={`${thClass} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    <Loader2 className="h-5 w-5 animate-spin inline" />
                  </td>
                </tr>
              ) : !data || data.docs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10">
                    <EmptyState icon={CheckCircle2} title="Nothing here" message="No failed transactions for this filter." />
                  </td>
                </tr>
              ) : (
                data.docs.map((tx) => (
                  <tr key={tx._id} className="hover:bg-slate-50/60 align-top">
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{fmtDate(tx.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-700">{tx.event}</div>
                      {tx.sourceType && <div className="text-xs text-slate-400">{tx.sourceType}</div>}
                      <div className="mt-0.5">
                        <Badge tone={tx.status === 'unresolved' ? 'rose' : tx.status === 'replayed' ? 'emerald' : 'slate'}>
                          {tx.status}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-xs">{tx.failedReason}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-700 whitespace-nowrap">
                      {typeof tx.amount === 'number' ? money(tx.amount) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {tx.status === 'unresolved' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={RefreshCw}
                            onClick={() => replay.mutate(tx._id)}
                            loading={replay.isPending && replay.variables === tx._id}
                          >
                            Replay
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDismissing(tx)}>
                            Dismiss
                          </Button>
                        </div>
                      ) : (
                        <div className="text-right text-xs text-slate-400">{tx.resolutionNote || '—'}</div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
            <span>
              Page {data.currentPage} of {data.totalPages} · {data.total} total
            </span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Prev
              </Button>
              <Button variant="secondary" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {dismissing && (
        <Modal
          title="Dismiss failed transaction"
          onClose={() => setDismissing(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDismissing(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={dismiss.isPending}
                disabled={!note.trim()}
                onClick={() => dismissing && dismiss.mutate({ id: dismissing._id, reason: note.trim() })}
              >
                Dismiss
              </Button>
            </>
          }
        >
          <p className="text-sm text-slate-600 mb-3">
            Dismiss only if this entry genuinely should not post (duplicate or test data). A reason is required for the audit
            trail.
          </p>
          <FormField label="Reason" required>
            <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why is this being dismissed?" />
          </FormField>
        </Modal>
      )}
    </div>
  );
};

export default Accounting;
