import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { Medicine, Batch } from '@/shared/types';
import * as branchApi from '@/features/branch/api/branch.api';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as stockTransferApi from '../api/stockTransfer.api';

interface Line {
  key: string;
  medicine: Medicine;
  batch: Batch;
  quantity: number;
}

export const StockTransferFormDrawer: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const [fromBranchId, setFromBranchId] = useState('');
  const [toBranchId, setToBranchId] = useState('');
  const [medSearch, setMedSearch] = useState('');
  const [pendingMedicine, setPendingMedicine] = useState<Medicine | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: branchApi.listBranches });

  const { data: medResults } = useQuery({
    queryKey: ['transfer-medicine-search', medSearch],
    queryFn: () => medicineApi.listMedicines({ search: medSearch, limit: 8 }),
    enabled: medSearch.trim().length >= 2,
  });

  const { data: sourceBatches } = useQuery({
    queryKey: ['transfer-source-batches', pendingMedicine?._id, fromBranchId],
    queryFn: () => medicineApi.listBatchesForMedicine(pendingMedicine!._id, fromBranchId),
    enabled: !!pendingMedicine && !!fromBranchId,
  });

  const addLine = (batch: Batch) => {
    if (!pendingMedicine) return;
    setLines((prev) => [...prev, { key: `${batch._id}-${Date.now()}`, medicine: pendingMedicine, batch, quantity: 1 }]);
    setPendingMedicine(null);
    setMedSearch('');
  };

  const updateQty = (key: string, quantity: number) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, quantity } : l)));
  const removeLine = (key: string) => setLines((prev) => prev.filter((l) => l.key !== key));

  const handleSubmit = async () => {
    if (!fromBranchId || !toBranchId) { setError('Select both source and destination branches.'); return; }
    if (fromBranchId === toBranchId) { setError('Source and destination branch must be different.'); return; }
    if (lines.length === 0) { setError('Add at least one item.'); return; }
    setError('');
    setSaving(true);
    try {
      await stockTransferApi.createTransfer({
        fromBranchId,
        toBranchId,
        items: lines.map((l) => ({ medicineId: l.medicine._id, batchId: l.batch._id, quantity: l.quantity })),
        notes: notes || undefined,
      });
      toast.success('Stock transfer requested');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not request stock transfer.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title="Request Stock Transfer"
      subtitle="Move batches from one branch to another"
      onClose={onClose}
      widthClass="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Request Transfer</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="From Branch" required>
            <Select value={fromBranchId} onChange={(e) => { setFromBranchId(e.target.value); setLines([]); }}>
              <option value="">Select…</option>
              {branches?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </Select>
          </FormField>
          <FormField label="To Branch" required>
            <Select value={toBranchId} onChange={(e) => setToBranchId(e.target.value)}>
              <option value="">Select…</option>
              {branches?.filter((b) => b._id !== fromBranchId).map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </Select>
          </FormField>
        </div>

        {fromBranchId && (
          <FormField label="Add Item" hint="Search a medicine, then pick which batch to transfer">
            <div className="relative">
              <Input value={medSearch} onChange={(e) => { setMedSearch(e.target.value); setPendingMedicine(null); }} placeholder="Search medicine…" />
              {!pendingMedicine && medResults && medResults.docs.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                  {medResults.docs.map((m) => (
                    <button key={m._id} onClick={() => setPendingMedicine(m)} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                      <div className="text-sm font-semibold text-slate-800">{m.name}</div>
                    </button>
                  ))}
                </div>
              )}
              {pendingMedicine && (
                <div className="mt-2 bg-slate-50 border border-slate-200 rounded-xl p-2 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500 px-1">Batches for {pendingMedicine.name}</div>
                  {!sourceBatches || sourceBatches.length === 0 ? (
                    <p className="text-xs text-slate-400 px-1 py-2">No stock at source branch.</p>
                  ) : (
                    sourceBatches.filter((b) => b.quantity > 0).map((b) => (
                      <button key={b._id} onClick={() => addLine(b)} className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-white flex justify-between text-xs">
                        <span className="font-semibold text-slate-700">{b.batchNo}</span>
                        <span className="text-slate-500">{b.quantity} avail. · exp {new Date(b.expiryDate).toLocaleDateString('en-IN')}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </FormField>
        )}

        {lines.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Medicine', 'Batch', 'Available', 'Qty', ''].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lines.map((l) => (
                  <tr key={l.key}>
                    <td className="px-3 py-2 font-semibold text-slate-700">{l.medicine.name}</td>
                    <td className="px-3 py-2 text-slate-600">{l.batch.batchNo}</td>
                    <td className="px-3 py-2 text-slate-500">{l.batch.quantity}</td>
                    <td className="px-3 py-2 w-20">
                      <Input type="number" min={1} max={l.batch.quantity} value={l.quantity} onChange={(e) => updateQty(l.key, Math.min(l.batch.quantity, Number(e.target.value)))} className="py-1! px-2! text-xs" />
                    </td>
                    <td className="px-3 py-2 text-right"><button onClick={() => removeLine(l.key)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <FormField label="Notes">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes for this transfer" />
        </FormField>
      </div>
    </Drawer>
  );
};

export default StockTransferFormDrawer;
