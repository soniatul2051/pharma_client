import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Landmark, Plus, Play, Square, ArrowDownCircle, ArrowUpCircle, Check, RotateCcw } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as crApi from '../api/cashRegister.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const DENOMINATIONS = [500, 200, 100, 50, 20, 10, 5, 2, 1];

export const CashRegisters: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [showNewReg, setShowNewReg] = useState(false);
  const [regName, setRegName] = useState('');
  const [regCode, setRegCode] = useState('');

  const [openModal, setOpenModal] = useState(false);
  const [selectedRegId, setSelectedRegId] = useState('');
  const [openingCash, setOpeningCash] = useState(0);

  const [txnShift, setTxnShift] = useState<crApi.CashShiftRecord | null>(null);
  const [txnType, setTxnType] = useState<'cash_in' | 'cash_out'>('cash_in');
  const [txnAmount, setTxnAmount] = useState(0);
  const [txnReason, setTxnReason] = useState('');

  const [closeTarget, setCloseTarget] = useState<crApi.CashShiftRecord | null>(null);
  const [denomCounts, setDenomCounts] = useState<Record<number, number>>({});
  const [handoverNote, setHandoverNote] = useState('');
  const [busy, setBusy] = useState(false);

  const { data: registers = [], refetch: refetchRegs } = useQuery({
    queryKey: ['cash-registers', activeBranchId],
    queryFn: () => crApi.listRegisters(activeBranchId ?? undefined),
  });

  const { data: shifts = [], isLoading, refetch: refetchShifts } = useQuery({
    queryKey: ['cash-shifts', activeBranchId],
    queryFn: () => crApi.listShifts({ branchId: activeBranchId ?? undefined }),
  });

  const handleCreateRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranchId) { toast.error('Select a branch first.'); return; }
    setBusy(true);
    try {
      await crApi.createRegister({ branchId: activeBranchId, name: regName, code: regCode });
      toast.success('Cash register created');
      setShowNewReg(false);
      setRegName('');
      setRegCode('');
      refetchRegs();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not create register.'));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await crApi.openShift({ registerId: selectedRegId, openingCash });
      toast.success('Shift opened');
      setOpenModal(false);
      refetchShifts();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not open shift.'));
    } finally {
      setBusy(false);
    }
  };

  const handleTxn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txnShift) return;
    setBusy(true);
    try {
      await crApi.addCashTransaction(txnShift._id, { type: txnType, amount: txnAmount, reason: txnReason });
      toast.success('Cash transaction recorded');
      setTxnShift(null);
      setTxnAmount(0);
      setTxnReason('');
      refetchShifts();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not record transaction.'));
    } finally {
      setBusy(false);
    }
  };

  const countedTotal = DENOMINATIONS.reduce((sum, d) => sum + d * (denomCounts[d] || 0), 0);

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closeTarget) return;
    setBusy(true);
    try {
      const denominations = DENOMINATIONS.map((d) => ({ denomination: d, count: denomCounts[d] || 0 }));
      await crApi.closeShift(closeTarget._id, { denominations, handoverNote: handoverNote || undefined });
      toast.success('Shift closed');
      setCloseTarget(null);
      setDenomCounts({});
      setHandoverNote('');
      refetchShifts();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not close shift.'));
    } finally {
      setBusy(false);
    }
  };

  const handleApproveDiscrepancy = async (id: string) => {
    try {
      await crApi.approveDiscrepancy(id, 'approved', 'Reviewed by manager');
      toast.success('Discrepancy approved');
      refetchShifts();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not approve discrepancy.'));
    }
  };

  const handleReopen = async (id: string) => {
    try {
      await crApi.reopenShift(id, 'Manager requested recount');
      toast.success('Shift reopened');
      refetchShifts();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not reopen shift.'));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cash Registers & Shifts"
        subtitle="Manage POS cash drawers, shift openings/closings, denominations, and reconciliation"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="secondary" icon={Plus} onClick={() => setShowNewReg(true)}>New Register</Button>
            <Button
              icon={Play}
              disabled={!registers.length}
              onClick={() => {
                setSelectedRegId(registers[0]?._id ?? '');
                setOpenModal(true);
              }}
            >
              Open Shift
            </Button>
          </div>
        }
      />

      {registers.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {registers.map((r) => (
            <div key={r._id} className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Landmark className="h-4.5 w-4.5 text-indigo-600" />
                <div>
                  <div className="text-sm font-bold text-slate-800">{r.name}</div>
                  <div className="text-[11px] font-mono text-slate-400">{r.code}</div>
                </div>
              </div>
              <Badge tone="emerald">Active</Badge>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-slate-400">Loading shifts…</div>
        ) : !shifts.length ? (
          <div className="p-10"><EmptyState title="No shifts yet" message="Create a register and open a shift to track cash." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-[10.5px] font-bold uppercase text-slate-500">
                  <th className="px-4 py-3">Shift / Register</th>
                  <th className="px-4 py-3">Cashier</th>
                  <th className="px-4 py-3">Opening</th>
                  <th className="px-4 py-3">Sales (Cash / UPI / Card)</th>
                  <th className="px-4 py-3">Expected</th>
                  <th className="px-4 py-3">Actual / Diff</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shifts.map((s) => (
                  <tr key={s._id}>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-bold text-slate-800">{s.shiftNumber}</div>
                      <div className="text-[11px] text-slate-400">
                        {typeof s.registerId === 'string' ? s.registerId : s.registerId?.name}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {typeof s.cashierId === 'string' ? s.cashierId : s.cashierId?.name}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{currency(s.openingCash)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {currency(s.paymentSummary.cash)} / {currency(s.paymentSummary.upi)} / {currency(s.paymentSummary.card)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{currency(s.expectedCash)}</td>
                    <td className="px-4 py-3 text-xs">
                      {s.actualCash !== undefined ? (
                        <div>
                          <div className="font-semibold text-slate-800">{currency(s.actualCash)}</div>
                          <div className={s.discrepancy === 0 ? 'text-emerald-600' : 'text-rose-600 font-semibold'}>
                            {s.discrepancy >= 0 ? `+${currency(s.discrepancy)}` : currency(s.discrepancy)}
                          </div>
                        </div>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={s.status === 'open' ? 'emerald' : 'slate'}>{s.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {s.status === 'open' ? (
                          <>
                            <Button size="sm" variant="secondary" icon={ArrowDownCircle} onClick={() => { setTxnType('cash_in'); setTxnShift(s); }}>
                              Cash In/Out
                            </Button>
                            <Button size="sm" icon={Square} onClick={() => setCloseTarget(s)}>
                              Close
                            </Button>
                          </>
                        ) : (
                          <>
                            {s.discrepancyStatus === 'pending' && (
                              <Button size="sm" variant="secondary" icon={Check} onClick={() => handleApproveDiscrepancy(s._id)}>
                                Approve Diff
                              </Button>
                            )}
                            <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => handleReopen(s._id)}>
                              Reopen
                            </Button>
                          </>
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

      {showNewReg && (
        <Modal title="New Cash Register" onClose={() => setShowNewReg(false)}>
          <form onSubmit={handleCreateRegister} className="space-y-3">
            <FormField label="Register Name" required>
              <Input value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="Counter 1" required />
            </FormField>
            <FormField label="Code" required>
              <Input value={regCode} onChange={(e) => setRegCode(e.target.value)} placeholder="POS-01" required />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowNewReg(false)}>Cancel</Button>
              <Button type="submit" loading={busy}>Create</Button>
            </div>
          </form>
        </Modal>
      )}

      {openModal && (
        <Modal title="Open Register Shift" onClose={() => setOpenModal(false)}>
          <form onSubmit={handleOpenShift} className="space-y-3">
            <FormField label="Cash Register" required>
              <Select value={selectedRegId} onChange={(e) => setSelectedRegId(e.target.value)} required>
                {registers.map((r) => <option key={r._id} value={r._id}>{r.name} ({r.code})</option>)}
              </Select>
            </FormField>
            <FormField label="Opening Cash Balance (₹)" required>
              <Input type="number" min={0} value={openingCash} onChange={(e) => setOpeningCash(Number(e.target.value))} required />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpenModal(false)}>Cancel</Button>
              <Button type="submit" loading={busy}>Open Shift</Button>
            </div>
          </form>
        </Modal>
      )}

      {txnShift && (
        <Modal title={`Cash In / Out — ${txnShift.shiftNumber}`} onClose={() => setTxnShift(null)}>
          <form onSubmit={handleTxn} className="space-y-3">
            <div className="flex gap-2">
              <Button type="button" size="sm" variant={txnType === 'cash_in' ? 'primary' : 'secondary'} icon={ArrowDownCircle} onClick={() => setTxnType('cash_in')}>
                Cash In
              </Button>
              <Button type="button" size="sm" variant={txnType === 'cash_out' ? 'primary' : 'secondary'} icon={ArrowUpCircle} onClick={() => setTxnType('cash_out')}>
                Cash Out
              </Button>
            </div>
            <FormField label="Amount (₹)" required>
              <Input type="number" min={1} value={txnAmount} onChange={(e) => setTxnAmount(Number(e.target.value))} required />
            </FormField>
            <FormField label="Reason" required>
              <Input value={txnReason} onChange={(e) => setTxnReason(e.target.value)} placeholder="Petty cash / change float" required />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setTxnShift(null)}>Cancel</Button>
              <Button type="submit" loading={busy}>Record</Button>
            </div>
          </form>
        </Modal>
      )}

      {closeTarget && (
        <Modal title={`Close Shift — ${closeTarget.shiftNumber}`} onClose={() => setCloseTarget(null)} widthClass="max-w-lg">
          <form onSubmit={handleCloseShift} className="space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex justify-between text-xs">
              <span>Expected Cash: <strong>{currency(closeTarget.expectedCash)}</strong></span>
              <span>Counted Total: <strong className="text-indigo-600">{currency(countedTotal)}</strong></span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DENOMINATIONS.map((d) => (
                <FormField key={d} label={`₹${d} ×`}>
                  <Input
                    type="number"
                    min={0}
                    value={denomCounts[d] ?? 0}
                    onChange={(e) => setDenomCounts((p) => ({ ...p, [d]: Math.max(0, Number(e.target.value)) }))}
                  />
                </FormField>
              ))}
            </div>
            <FormField label="Handover Note">
              <Input value={handoverNote} onChange={(e) => setHandoverNote(e.target.value)} placeholder="Optional handover remarks" />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setCloseTarget(null)}>Cancel</Button>
              <Button type="submit" loading={busy}>Close Shift</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default CashRegisters;
