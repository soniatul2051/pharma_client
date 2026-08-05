import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Snowflake, AlertTriangle } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { Badge } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { StockAdjustmentType, type Medicine, type Batch } from '@/shared/types';
import * as medicineApi from '../api/medicine.api';
import type { CreateBatchInput } from '../api/medicine.api';
import * as assetApi from '@/features/asset/api/asset.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const emptyBatchForm = (medicineId: string, branchId: string): CreateBatchInput => ({
  medicineId,
  branchId,
  batchNo: '',
  expiryDate: '',
  purchasePrice: 0,
  sellingPrice: 0,
  quantity: 0,
  rackLocation: '',
});

const ADJUSTMENT_LABELS: Record<StockAdjustmentType, string> = {
  [StockAdjustmentType.DAMAGE]: 'Damage',
  [StockAdjustmentType.BREAKAGE]: 'Breakage',
  [StockAdjustmentType.WRITE_OFF]: 'Write-off',
  [StockAdjustmentType.THEFT]: 'Theft',
  [StockAdjustmentType.RECOUNT]: 'Recount correction',
};

const isExpiringSoon = (expiryDate: string, alertDays: number) => {
  const days = (new Date(expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  return days <= alertDays;
};

export const BatchesDrawer: React.FC<{ medicine: Medicine; onClose: () => void }> = ({ medicine, onClose }) => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [batchForm, setBatchForm] = useState<CreateBatchInput>(emptyBatchForm(medicine._id, activeBranchId ?? ''));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [adjustBatch, setAdjustBatch] = useState<Batch | null>(null);
  const [clearingExcursionFor, setClearingExcursionFor] = useState<Batch | null>(null);
  const [clearingExcursion, setClearingExcursion] = useState(false);

  const { data: batches, isLoading } = useQuery({
    queryKey: ['batches', medicine._id, activeBranchId],
    queryFn: () => medicineApi.listBatchesForMedicine(medicine._id, activeBranchId ?? undefined),
    enabled: !!activeBranchId,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['batches', medicine._id, activeBranchId] });

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await medicineApi.createBatch(batchForm);
      toast.success('Batch added');
      setShowAddForm(false);
      setBatchForm(emptyBatchForm(medicine._id, activeBranchId ?? ''));
      refresh();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not add batch.'));
    } finally {
      setSaving(false);
    }
  };

  const totalQty = batches?.reduce((sum, b) => sum + b.quantity, 0) ?? 0;

  const handleClearExcursion = async () => {
    if (!clearingExcursionFor) return;
    setClearingExcursion(true);
    try {
      await assetApi.clearExcursion(clearingExcursionFor._id);
      toast.success('Excursion cleared — batch is sellable again.');
      setClearingExcursionFor(null);
      refresh();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not clear this excursion.'));
    } finally {
      setClearingExcursion(false);
    }
  };

  return (
    <>
      <Drawer
        title={medicine.name}
        subtitle={`${medicine.medicineId ?? ''} · Batches for current branch · Total stock: ${totalQty} ${medicine.unit}`}
        onClose={onClose}
        widthClass="max-w-2xl"
      >
        {!activeBranchId ? (
          <EmptyState title="No branch selected" message="Select an active branch to view and manage batches." />
        ) : (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button size="sm" icon={Plus} onClick={() => setShowAddForm((v) => !v)}>
                {showAddForm ? 'Cancel' : 'Add Batch'}
              </Button>
            </div>

            {showAddForm && (
              <form onSubmit={handleAddBatch} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Batch No" required>
                    <Input
                      required
                      value={batchForm.batchNo}
                      onChange={(e) => setBatchForm((f) => ({ ...f, batchNo: e.target.value }))}
                    />
                  </FormField>
                  <FormField label="Expiry Date" required>
                    <Input
                      type="date"
                      required
                      value={batchForm.expiryDate}
                      onChange={(e) => setBatchForm((f) => ({ ...f, expiryDate: e.target.value }))}
                    />
                  </FormField>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <FormField label="Quantity" required>
                    <Input
                      type="number"
                      min={0}
                      required
                      value={batchForm.quantity}
                      onChange={(e) => setBatchForm((f) => ({ ...f, quantity: Number(e.target.value) }))}
                    />
                  </FormField>
                  <FormField label="Purchase Price" required>
                    <Input
                      type="number"
                      min={0}
                      required
                      value={batchForm.purchasePrice}
                      onChange={(e) => setBatchForm((f) => ({ ...f, purchasePrice: Number(e.target.value) }))}
                    />
                  </FormField>
                  <FormField label="Selling Price (MRP)" required>
                    <Input
                      type="number"
                      min={0}
                      required
                      value={batchForm.sellingPrice}
                      onChange={(e) => setBatchForm((f) => ({ ...f, sellingPrice: Number(e.target.value) }))}
                    />
                  </FormField>
                </div>
                <FormField label="Rack Location">
                  <Input
                    value={batchForm.rackLocation}
                    onChange={(e) => setBatchForm((f) => ({ ...f, rackLocation: e.target.value }))}
                    placeholder={medicine.rackLocation || 'A1-04'}
                  />
                </FormField>
                <div className="flex justify-end">
                  <Button type="submit" size="sm" loading={saving}>
                    Save Batch
                  </Button>
                </div>
              </form>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {['Batch No', 'Expiry', 'Qty', 'MRP', 'Rack', 'Status', ''].map((h) => (
                        <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="px-3 py-8 text-center text-xs text-slate-400">Loading…</td>
                      </tr>
                    ) : !batches || batches.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-3 py-8">
                          <EmptyState title="No batches yet" message="Add a batch to start tracking stock for this medicine." />
                        </td>
                      </tr>
                    ) : (
                      batches.map((b) => (
                        <tr key={b._id} className="hover:bg-slate-50/60">
                          <td className="px-3 py-2.5 font-semibold text-slate-700">{b.batchNo}</td>
                          <td className="px-3 py-2.5 text-slate-600">
                            {new Date(b.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{b.quantity}</td>
                          <td className="px-3 py-2.5 text-slate-600">{currency(b.sellingPrice)}</td>
                          <td className="px-3 py-2.5 text-slate-500">{b.rackLocation || '—'}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {b.isTemperatureExcursion && (
                                <Badge tone="rose" className="inline-flex items-center gap-1">
                                  <Snowflake className="h-2.5 w-2.5" /> Blocked
                                </Badge>
                              )}
                              {isExpiringSoon(b.expiryDate, medicine.expiryAlertDays) && (
                                <Badge tone="amber" className="inline-flex items-center gap-1">
                                  <AlertTriangle className="h-2.5 w-2.5" /> Expiring
                                </Badge>
                              )}
                              {b.quantity === 0 && <Badge tone="slate">Out of stock</Badge>}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            {b.isTemperatureExcursion && (
                              <button
                                onClick={() => setClearingExcursionFor(b)}
                                className="text-xs font-semibold text-rose-600 hover:text-rose-700 mr-3"
                              >
                                Clear Excursion
                              </button>
                            )}
                            <button
                              onClick={() => setAdjustBatch(b)}
                              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                            >
                              Adjust
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {adjustBatch && (
        <StockAdjustModal
          batch={adjustBatch}
          onClose={() => setAdjustBatch(null)}
          onAdjusted={() => {
            setAdjustBatch(null);
            refresh();
          }}
        />
      )}

      {clearingExcursionFor && (
        <ConfirmDialog
          title="Clear Temperature Excursion?"
          message={`Batch ${clearingExcursionFor.batchNo} will be unblocked and sellable again. Only do this after confirming the stock is still safe to dispense.`}
          confirmLabel="Clear Excursion"
          danger={false}
          loading={clearingExcursion}
          onConfirm={handleClearExcursion}
          onCancel={() => setClearingExcursionFor(null)}
        />
      )}
    </>
  );
};

const StockAdjustModal: React.FC<{ batch: Batch; onClose: () => void; onAdjusted: () => void }> = ({
  batch,
  onClose,
  onAdjusted,
}) => {
  const [type, setType] = useState<StockAdjustmentType>(StockAdjustmentType.DAMAGE);
  const [quantityDelta, setQuantityDelta] = useState<number>(0);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quantityDelta === 0) {
      setError('Enter a non-zero quantity adjustment.');
      return;
    }
    if (!reason.trim()) {
      setError('A reason is required for every stock adjustment.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await medicineApi.adjustStock({ batchId: batch._id, quantityDelta, type, reason });
      toast.success('Stock adjusted');
      onAdjusted();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not adjust stock.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Adjust Stock — Batch ${batch.batchNo}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>
            Apply Adjustment
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        <p className="text-xs text-slate-500">Current quantity: <span className="font-semibold text-slate-700">{batch.quantity}</span></p>
        <FormField label="Adjustment Type" required>
          <Select value={type} onChange={(e) => setType(e.target.value as StockAdjustmentType)}>
            {Object.values(StockAdjustmentType).map((t) => (
              <option key={t} value={t}>
                {ADJUSTMENT_LABELS[t]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Quantity Change" required hint="Negative to reduce stock (damage/theft/write-off), positive to add (recount found extra).">
          <Input type="number" required value={quantityDelta} onChange={(e) => setQuantityDelta(Number(e.target.value))} />
        </FormField>
        <FormField label="Reason" required>
          <Textarea required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Water damage during monsoon leak" />
        </FormField>
      </form>
    </Modal>
  );
};

export default BatchesDrawer;
