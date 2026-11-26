import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ShieldAlert, Plus, Check, Ban, Lock, Trash2, RotateCcw } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { EmptyState } from '@/shared/ui/EmptyState';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as recallApi from '../api/recall.api';

export const Recalls: React.FC = () => {
  const [newOpen, setNewOpen] = useState(false);
  const [medicineId, setMedicineId] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [severity, setSeverity] = useState<'class_i' | 'class_ii' | 'class_iii'>('class_i');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const { data: recalls = [], isLoading, refetch } = useQuery({
    queryKey: ['recalls'],
    queryFn: () => recallApi.listRecalls(),
  });

  const { data: meds } = useQuery({
    queryKey: ['medicines-for-recall'],
    queryFn: () => medicineApi.listMedicines({ limit: 100 }),
    enabled: newOpen,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await recallApi.createRecall({ medicineId, batchNo, severity, reason });
      toast.success('Medicine recall reported');
      setNewOpen(false);
      setMedicineId('');
      setBatchNo('');
      setReason('');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not create recall.'));
    } finally {
      setBusy(false);
    }
  };

  const handleTransition = async (id: string, action: 'verify' | 'block-sale' | 'quarantine' | 'close') => {
    try {
      await recallApi.transitionRecall(id, action);
      toast.success(`Recall updated (${action})`);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Action failed.'));
    }
  };

  const handleResolve = async (id: string, method: 'returned_to_supplier' | 'disposed') => {
    try {
      await recallApi.resolveRecall(id, method);
      toast.success('Recalled stock cleared');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not resolve recall.'));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Medicine Recalls"
        subtitle="Batch-level recall alerts, automatic POS/transfer sale blocking, quarantine, and disposal"
        actions={<Button icon={Plus} onClick={() => setNewOpen(true)}>Report Recall</Button>}
      />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-slate-400">Loading recalls…</div>
        ) : !recalls.length ? (
          <div className="p-10"><EmptyState title="No active recalls" message="Report a manufacturer or regulatory batch recall here." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-[10.5px] font-bold uppercase text-slate-500">
                  <th className="px-4 py-3">Recall #</th>
                  <th className="px-4 py-3">Medicine / Batch</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Impact</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recalls.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800">{r.recallNumber}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5 text-rose-500" />
                        {r.medicineName}
                      </div>
                      <div className="text-[11px] text-slate-400">Batch {r.batchNo} · {r.reason}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={r.severity === 'class_i' ? 'rose' : 'amber'}>{r.severity.toUpperCase()}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {r.affectedBranchIds.length} branch(es) · {r.affectedStockQty} units · {r.affectedInvoiceIds.length} invoice(s)
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={r.status === 'closed' ? 'emerald' : 'rose'}>{r.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                        {r.status === 'reported' && (
                          <Button size="sm" variant="secondary" icon={Check} onClick={() => handleTransition(r._id, 'verify')}>
                            Verify & Block
                          </Button>
                        )}
                        {r.status === 'verified' && (
                          <Button size="sm" variant="secondary" icon={Ban} onClick={() => handleTransition(r._id, 'quarantine')}>
                            Quarantine
                          </Button>
                        )}
                        {(r.status === 'sale_blocked' || r.status === 'quarantined') && (
                          <>
                            <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => handleResolve(r._id, 'returned_to_supplier')}>
                              Return
                            </Button>
                            <Button size="sm" variant="ghost" icon={Trash2} onClick={() => handleResolve(r._id, 'disposed')}>
                              Dispose
                            </Button>
                          </>
                        )}
                        {(r.status === 'returned_or_disposed' || r.status === 'quarantined') && (
                          <Button size="sm" icon={Lock} onClick={() => handleTransition(r._id, 'close')}>
                            Close
                          </Button>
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

      {newOpen && (
        <Modal title="Report Medicine Recall" onClose={() => setNewOpen(false)}>
          <form onSubmit={handleCreate} className="space-y-3">
            <FormField label="Medicine" required>
              <Select value={medicineId} onChange={(e) => setMedicineId(e.target.value)} required>
                <option value="">Select medicine…</option>
                {(meds?.docs ?? []).map((m) => (
                  <option key={m._id} value={m._id}>{m.name} ({m.medicineId})</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Batch Number" required>
              <Input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} placeholder="e.g. DL650-A1" required />
            </FormField>
            <FormField label="Severity">
              <Select value={severity} onChange={(e) => setSeverity(e.target.value as any)}>
                <option value="class_i">Class I (Critical / Life-Threatening)</option>
                <option value="class_ii">Class II (Moderate Risk)</option>
                <option value="class_iii">Class III (Low Risk / Labeling)</option>
              </Select>
            </FormField>
            <FormField label="Recall Reason" required>
              <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} required />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" loading={busy}>Report Recall</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Recalls;
