import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trash2, X } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Medicine, Supplier } from '@/shared/types';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as supplierApi from '@/features/supplier/api/supplier.api';
import * as purchaseOrderApi from '../api/purchaseOrder.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

interface Line {
  key: string;
  medicine: Medicine;
  quantity: number;
  rate: number;
}

export const PurchaseOrderFormDrawer: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [medSearch, setMedSearch] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [expectedDate, setExpectedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { data: supplierResults } = useQuery({
    queryKey: ['po-supplier-search', supplierSearch],
    queryFn: () => supplierApi.listSuppliers({ search: supplierSearch, limit: 8 }),
    enabled: supplierSearch.trim().length >= 2,
  });

  const { data: medResults } = useQuery({
    queryKey: ['po-medicine-search', medSearch],
    queryFn: () => medicineApi.listMedicines({ search: medSearch, limit: 8 }),
    enabled: medSearch.trim().length >= 2,
  });

  const addLine = (medicine: Medicine) => {
    setLines((prev) => [...prev, { key: `${medicine._id}-${Date.now()}`, medicine, quantity: 1, rate: 0 }]);
    setMedSearch('');
  };
  const updateLine = (key: string, patch: Partial<Line>) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const removeLine = (key: string) => setLines((prev) => prev.filter((l) => l.key !== key));

  const total = lines.reduce((s, l) => s + l.quantity * l.rate, 0);

  const handleSubmit = async () => {
    if (!activeBranchId) { setError('No active branch selected.'); return; }
    if (!supplier) { setError('Select a supplier.'); return; }
    if (lines.length === 0) { setError('Add at least one item.'); return; }
    setError('');
    setSaving(true);
    try {
      await purchaseOrderApi.createPurchaseOrder({
        branchId: activeBranchId,
        supplierId: supplier._id,
        items: lines.map((l) => ({ medicineId: l.medicine._id, quantity: l.quantity, rate: l.rate })),
        expectedDate: expectedDate || undefined,
        notes: notes || undefined,
      });
      toast.success('Purchase order created');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create purchase order.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title="New Purchase Order"
      subtitle="Auto-assigned a PO number on save"
      onClose={onClose}
      widthClass="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Create Purchase Order</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <div className="space-y-4">
        <FormField label="Supplier" required>
          {supplier ? (
            <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3">
              <div>
                <div className="text-sm font-semibold text-slate-800">{supplier.name}</div>
                <div className="text-[11px] text-slate-400">{supplier.supplierId}</div>
              </div>
              <button onClick={() => setSupplier(null)} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <div className="relative">
              <Input value={supplierSearch} onChange={(e) => setSupplierSearch(e.target.value)} placeholder="Search supplier by name…" />
              {supplierResults && supplierResults.docs.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                  {supplierResults.docs.map((s) => (
                    <button key={s._id} onClick={() => { setSupplier(s); setSupplierSearch(''); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                      <div className="text-sm font-semibold text-slate-800">{s.name}</div>
                      <div className="text-[11px] text-slate-400">{s.supplierId}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </FormField>

        <FormField label="Add Item">
          <div className="relative">
            <Input value={medSearch} onChange={(e) => setMedSearch(e.target.value)} placeholder="Search medicine…" />
            {medResults && medResults.docs.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                {medResults.docs.map((m) => (
                  <button key={m._id} onClick={() => addLine(m)} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                    <div className="text-sm font-semibold text-slate-800">{m.name}</div>
                    <div className="text-[11px] text-slate-400">{m.genericName || '—'}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </FormField>

        {lines.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Medicine', 'Qty', 'Rate', 'Total', ''].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lines.map((l) => (
                  <tr key={l.key}>
                    <td className="px-3 py-2 font-semibold text-slate-700">{l.medicine.name}</td>
                    <td className="px-3 py-2 w-20"><Input type="number" min={1} value={l.quantity} onChange={(e) => updateLine(l.key, { quantity: Number(e.target.value) })} className="py-1! px-2! text-xs" /></td>
                    <td className="px-3 py-2 w-24"><Input type="number" min={0} value={l.rate} onChange={(e) => updateLine(l.key, { rate: Number(e.target.value) })} className="py-1! px-2! text-xs" /></td>
                    <td className="px-3 py-2 text-slate-600">{currency(l.quantity * l.rate)}</td>
                    <td className="px-3 py-2 text-right"><button onClick={() => removeLine(l.key)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-3 py-2 bg-slate-50 flex justify-between text-sm font-bold text-slate-700">
              <span>Total</span><span>{currency(total)}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Expected Date">
            <Input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
          </FormField>
        </div>
        <FormField label="Notes">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes for this order" />
        </FormField>
      </div>
    </Drawer>
  );
};

export default PurchaseOrderFormDrawer;
