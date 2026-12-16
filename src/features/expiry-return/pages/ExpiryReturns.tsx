import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, RotateCcw, Trash2, Check, Truck, FileCheck2, Coins, FileSpreadsheet, FileText, FileType, Sparkles, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { ExportMenu, downloadBlob } from '@/shared/ui/ExportMenu';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as expiryApi from '../api/expiryReturn.api';

type Tab = 'near-expiry' | 'returns' | 'disposals';
const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const ExpiryReturns: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [tab, setTab] = useState<Tab>('near-expiry');
  const [days, setDays] = useState<number>(90);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);
  // Credit-note form: the supplier's real note number and amount. A note for
  // less than cost is booked as a loss, so the amount must be what they sent.
  const [cnFor, setCnFor] = useState<expiryApi.ExpiryReturnRecord | null>(null);
  const [cnNo, setCnNo] = useState('');
  const [cnAmount, setCnAmount] = useState('');

  const { data: nearExpiry, isLoading: nearLoading, refetch: refetchNear } = useQuery({
    queryKey: ['near-expiry-dashboard', activeBranchId, days],
    queryFn: () => expiryApi.getNearExpiryDashboard({ branchId: activeBranchId ?? undefined, days }),
    enabled: tab === 'near-expiry',
  });

  const { data: returns, isLoading: returnsLoading, refetch: refetchReturns } = useQuery({
    queryKey: ['expiry-returns', activeBranchId],
    queryFn: () => expiryApi.listExpiryReturns({ branchId: activeBranchId ?? undefined }),
    enabled: tab === 'returns',
  });

  const { data: disposals, isLoading: disposalsLoading, refetch: refetchDisposals } = useQuery({
    queryKey: ['expiry-disposals', activeBranchId],
    queryFn: () => expiryApi.listDisposals(activeBranchId ?? undefined),
    enabled: tab === 'disposals',
  });

  const handleQuickReturn = async (row: expiryApi.NearExpiryRow) => {
    if (!row.supplierId) {
      toast.error('No supplier linked to this batch.');
      return;
    }
    setBusyId(row.batchId);
    try {
      await expiryApi.createExpiryReturn({
        branchId: row.branchId,
        supplierId: row.supplierId,
        items: [{ batchId: row.batchId, quantity: row.quantity }],
        submitImmediately: true,
        notes: 'Created from Near-Expiry Dashboard',
      });
      toast.success('Expiry return submitted');
      setTab('returns');
      refetchReturns();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not create expiry return.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickDispose = async (row: expiryApi.NearExpiryRow) => {
    setBusyId(row.batchId);
    try {
      await expiryApi.createDisposal({
        batchId: row.batchId,
        quantity: row.quantity,
        disposalMethod: 'authorized_agency',
        notes: 'Disposed from Near-Expiry Dashboard',
      });
      toast.success('Expired stock disposed & written off');
      refetchNear();
      refetchDisposals();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not dispose stock.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleAction = async (
    id: string,
    action: 'submit' | 'approve' | 'dispatch' | 'supplier-received',
  ) => {
    setBusyId(id);
    try {
      await expiryApi.transitionExpiryReturn(id, action);
      toast.success(`Return updated (${action})`);
      refetchReturns();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Action failed.'));
    } finally {
      setBusyId(null);
    }
  };

  const openCreditNote = (r: expiryApi.ExpiryReturnRecord) => {
    setCnFor(r);
    setCnNo('');
    setCnAmount(String(r.totalValue));
  };

  const handleRecordCnAndSettle = async () => {
    if (!cnFor) return;
    const amount = Number(cnAmount);
    if (!cnNo.trim() || !Number.isFinite(amount) || amount < 0) {
      toast.error('Enter the credit note number and amount.');
      return;
    }
    setBusyId(cnFor._id);
    try {
      await expiryApi.recordCreditNote(cnFor._id, { creditNoteNo: cnNo.trim(), creditNoteAmount: amount });
      if (amount > 0) await expiryApi.settleExpiryReturn(cnFor._id, amount);
      const short = Math.round((cnFor.totalValue - amount) * 100) / 100;
      toast.success(
        short > 0
          ? `Credit note recorded. ${currency(short)} below cost was booked as a loss.`
          : 'Credit note recorded and settled against the supplier payable.',
      );
      setCnFor(null);
      refetchReturns();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not record the credit note.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleSettleRemainder = async (r: expiryApi.ExpiryReturnRecord) => {
    const remaining = Math.round(((r.creditNoteAmount ?? r.totalValue) - r.settledAmount) * 100) / 100;
    if (remaining <= 0) return;
    setBusyId(r._id);
    try {
      await expiryApi.settleExpiryReturn(r._id, remaining);
      toast.success('Credit note settled');
      refetchReturns();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not settle the credit note.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRefreshDrafts = async () => {
    setDrafting(true);
    try {
      const res = await expiryApi.runAutoDraft();
      toast.success(
        res.drafts
          ? `${res.drafts} draft return(s), ${res.lines} batch line(s), ${currency(res.value)} at cost`
          : 'No stock is inside a supplier return window right now.',
      );
      setTab('returns');
      refetchReturns();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not refresh the drafts.'));
    } finally {
      setDrafting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Expiry Returns & Disposal"
        subtitle="Track near-expiry stock (30/60/90/180d), supplier returns, credit notes, and write-offs"
        actions={
          <div className="flex items-center gap-2">
            <Select value={String(days)} onChange={(e) => setDays(Number(e.target.value))} className="w-32">
              <option value="30">Next 30 days</option>
              <option value="60">Next 60 days</option>
              <option value="90">Next 90 days</option>
              <option value="180">Next 180 days</option>
            </Select>
            <ExportMenu<'excel' | 'csv' | 'pdf'>
              formats={[
                { format: 'excel', label: 'Excel', icon: FileSpreadsheet },
                { format: 'csv', label: 'CSV', icon: FileText },
                { format: 'pdf', label: 'PDF', icon: FileType },
              ]}
              onExport={async (fmt) => {
                const blob = await expiryApi.exportNearExpiryReport(
                  { branchId: activeBranchId ?? undefined, days },
                  fmt,
                );
                downloadBlob(blob, `near-expiry-${days}d.${fmt === 'excel' ? 'xlsx' : fmt}`);
              }}
            />
            <Button variant="secondary" icon={RefreshCw} loading={drafting} onClick={handleRefreshDrafts}>
              Draft supplier returns
            </Button>
          </div>
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto">
        {([
          ['near-expiry', 'Near-Expiry Stock', CalendarClock],
          ['returns', 'Expiry Returns', RotateCcw],
          ['disposals', 'Disposal Records', Trash2],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
              tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'near-expiry' && (
        <div className="space-y-4">
          {nearExpiry && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                ['Expired', nearExpiry.buckets.expired, 'text-rose-600'],
                ['≤ 30 Days', nearExpiry.buckets.days30, 'text-amber-600'],
                ['31–60 Days', nearExpiry.buckets.days60, 'text-amber-500'],
                ['61–90 Days', nearExpiry.buckets.days90, 'text-indigo-600'],
                ['91–180 Days', nearExpiry.buckets.days180, 'text-slate-600'],
              ].map(([label, bucket, color]) => (
                <div key={label as string} className="bg-white rounded-xl border border-slate-200 p-3.5">
                  <div className="text-[11px] font-semibold text-slate-400">{label as string}</div>
                  <div className={`text-lg font-extrabold mt-0.5 ${color as string}`}>
                    {(bucket as expiryApi.NearExpiryBucket).count} batches
                  </div>
                  <div className="text-xs text-slate-500">
                    {currency((bucket as expiryApi.NearExpiryBucket).value)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {nearExpiry?.truncated && (
            <p className="text-xs text-amber-600">
              Showing the {nearExpiry.rows.length} soonest-expiring batches. The totals above and the Excel / CSV export include all of them.
            </p>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {nearLoading ? (
              <div className="p-10 text-center text-sm text-slate-400">Loading…</div>
            ) : !nearExpiry?.rows.length ? (
              <div className="p-10"><EmptyState title="No near-expiry batches" message="No stock expires within the selected window." /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-left text-[10.5px] font-bold uppercase text-slate-500">
                      <th className="px-4 py-3">Medicine / Batch</th>
                      <th className="px-4 py-3">Supplier</th>
                      <th className="px-4 py-3">Expiry</th>
                      <th className="px-4 py-3">Qty</th>
                      <th className="px-4 py-3">Value</th>
                      <th className="px-4 py-3">Eligibility</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {nearExpiry.rows.map((r) => (
                      <tr key={r.batchId} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">{r.medicineName}</div>
                          <div className="text-[11px] text-slate-400">Batch {r.batchNo} · {r.branchName}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{r.supplierName}</td>
                        <td className="px-4 py-3">
                          <Badge tone={r.daysToExpiry < 0 ? 'rose' : r.daysToExpiry <= 30 ? 'amber' : 'slate'}>
                            {r.daysToExpiry < 0 ? `Expired ${Math.abs(r.daysToExpiry)}d` : `${r.daysToExpiry}d left`}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-700 font-semibold">{r.quantity}</td>
                        <td className="px-4 py-3 text-slate-700 font-semibold">{currency(r.stockValue)}</td>
                        <td className="px-4 py-3">
                          <Badge tone={r.eligibleForReturn ? 'emerald' : 'slate'}>
                            {r.eligibleForReturn ? 'Returnable' : 'Non-returnable'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {r.supplierId && r.eligibleForReturn && (
                              <Button size="sm" variant="secondary" loading={busyId === r.batchId} onClick={() => handleQuickReturn(r)}>
                                Return
                              </Button>
                            )}
                            <Button size="sm" variant="ghost" loading={busyId === r.batchId} onClick={() => handleQuickDispose(r)}>
                              Dispose
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'returns' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {returnsLoading ? (
            <div className="p-10 text-center text-sm text-slate-400">Loading…</div>
          ) : !returns?.docs.length ? (
            <div className="p-10"><EmptyState title="No expiry returns" message="Create a return from the Near-Expiry Stock tab." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-[10.5px] font-bold uppercase text-slate-500">
                    <th className="px-4 py-3">Return #</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Value</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Workflow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {returns.docs.map((r) => (
                    <tr key={r._id}>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-slate-700">
                        {r.returnNumber}
                        {r.autoGenerated && r.status === 'draft' && (
                          <span title={r.notes} className="ml-1.5 inline-flex items-center gap-0.5 font-sans text-[10px] font-semibold text-indigo-600">
                            <Sparkles className="h-3 w-3" /> Auto
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {typeof r.supplierId === 'string' ? r.supplierId : r.supplierId?.name}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {r.items.map((i) => `${i.medicineName} (${i.quantity})`).join(', ')}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{currency(r.totalValue)}</td>
                      <td className="px-4 py-3"><Badge tone={r.status === 'settled' ? 'emerald' : r.status === 'rejected' ? 'rose' : 'amber'}>{r.status}</Badge></td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {r.status === 'draft' && (
                            <Button size="sm" variant="secondary" icon={Check} loading={busyId === r._id} onClick={() => handleAction(r._id, 'submit')}>Submit</Button>
                          )}
                          {r.status === 'submitted' && (
                            <Button size="sm" variant="secondary" icon={Check} loading={busyId === r._id} onClick={() => handleAction(r._id, 'approve')}>Approve</Button>
                          )}
                          {r.status === 'approved' && (
                            <Button size="sm" variant="secondary" icon={Truck} loading={busyId === r._id} onClick={() => handleAction(r._id, 'dispatch')}>Dispatch</Button>
                          )}
                          {r.status === 'dispatched' && (
                            <Button size="sm" variant="secondary" icon={FileCheck2} loading={busyId === r._id} onClick={() => handleAction(r._id, 'supplier-received')}>Supplier Received</Button>
                          )}
                          {(r.status === 'supplier_received' || r.status === 'dispatched') && (
                            <Button size="sm" icon={Coins} loading={busyId === r._id} onClick={() => openCreditNote(r)}>Record Credit Note</Button>
                          )}
                          {r.status === 'credit_note_received' && (
                            <Button size="sm" icon={Coins} loading={busyId === r._id} onClick={() => handleSettleRemainder(r)}>Settle</Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'disposals' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {disposalsLoading ? (
            <div className="p-10 text-center text-sm text-slate-400">Loading…</div>
          ) : !disposals?.length ? (
            <div className="p-10"><EmptyState title="No disposal records" message="Disposed expired batches appear here." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-[10.5px] font-bold uppercase text-slate-500">
                    <th className="px-4 py-3">Medicine / Batch</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Loss</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {disposals.map((d) => (
                    <tr key={d._id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{d.medicineName}</div>
                        <div className="text-[11px] text-slate-400">Batch {d.batchNo}</div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{d.quantity}</td>
                      <td className="px-4 py-3 font-semibold text-rose-600">{currency(d.lossAmount)}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{d.disposalMethod}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{new Date(d.disposedAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {cnFor && (
        <Modal
          title={`Credit note for ${cnFor.returnNumber}`}
          onClose={() => setCnFor(null)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setCnFor(null)}>Cancel</Button>
              <Button icon={Coins} loading={busyId === cnFor._id} onClick={handleRecordCnAndSettle}>Record & Settle</Button>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Stock returned at cost: <span className="font-semibold text-slate-700">{currency(cnFor.totalValue)}</span>. If the
              supplier credits less, the difference is booked as a loss; more, as a gain.
            </p>
            <FormField label="Credit note number" required>
              <Input value={cnNo} onChange={(e) => setCnNo(e.target.value)} placeholder="As printed on the supplier's note" autoFocus />
            </FormField>
            <FormField label="Credit note amount (₹)" required>
              <Input type="number" min={0} step="0.01" value={cnAmount} onChange={(e) => setCnAmount(e.target.value)} />
            </FormField>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ExpiryReturns;
