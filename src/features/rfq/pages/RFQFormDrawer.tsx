import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trash2, X } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Textarea } from '@/shared/ui/Field';
import { Badge } from '@/shared/ui/Badge';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Medicine, Supplier } from '@/shared/types';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as supplierApi from '@/features/supplier/api/supplier.api';
import * as rfqApi from '../api/rfq.api';

interface Line {
  key: string;
  medicine: Medicine;
  quantity: number;
}

export const RFQFormDrawer: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [lines, setLines] = useState<Line[]>([]);
  const [medSearch, setMedSearch] = useState('');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { data: medResults } = useQuery({
    queryKey: ['rfq-medicine-search', medSearch],
    queryFn: () => medicineApi.listMedicines({ search: medSearch, limit: 8 }),
    enabled: medSearch.trim().length >= 2,
  });

  const { data: supplierResults } = useQuery({
    queryKey: ['rfq-supplier-search', supplierSearch],
    queryFn: () => supplierApi.listSuppliers({ search: supplierSearch, limit: 8 }),
    enabled: supplierSearch.trim().length >= 2,
  });

  const addLine = (medicine: Medicine) => {
    if (lines.some((l) => l.medicine._id === medicine._id)) { setMedSearch(''); return; }
    setLines((prev) => [...prev, { key: `${medicine._id}-${Date.now()}`, medicine, quantity: 1 }]);
    setMedSearch('');
  };
  const updateLine = (key: string, quantity: number) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, quantity } : l)));
  const removeLine = (key: string) => setLines((prev) => prev.filter((l) => l.key !== key));

  const addSupplier = (s: Supplier) => {
    if (suppliers.some((x) => x._id === s._id)) { setSupplierSearch(''); return; }
    setSuppliers((prev) => [...prev, s]);
    setSupplierSearch('');
  };
  const removeSupplier = (id: string) => setSuppliers((prev) => prev.filter((s) => s._id !== id));

  const handleSubmit = async () => {
    if (!activeBranchId) { setError('No active branch selected.'); return; }
    if (lines.length === 0) { setError('Add at least one item.'); return; }
    if (suppliers.length < 2) { setError('Select at least two suppliers to compare quotes from.'); return; }
    setError('');
    setSaving(true);
    try {
      await rfqApi.createRfq({
        branchId: activeBranchId,
        items: lines.map((l) => ({ medicineId: l.medicine._id, quantity: l.quantity })),
        supplierIds: suppliers.map((s) => s._id),
        expectedDate: expectedDate || undefined,
        notes: notes || undefined,
      });
      toast.success('RFQ created');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create RFQ.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title="New RFQ"
      subtitle="Request quotes from multiple suppliers for the same item list"
      onClose={onClose}
      widthClass="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Create RFQ</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <div className="space-y-4">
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
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Medicine', 'Qty', ''].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lines.map((l) => (
                  <tr key={l.key}>
                    <td className="px-3 py-2 font-semibold text-slate-700">{l.medicine.name}</td>
                    <td className="px-3 py-2 w-24"><Input type="number" min={1} value={l.quantity} onChange={(e) => updateLine(l.key, Number(e.target.value))} className="py-1! px-2! text-xs" /></td>
                    <td className="px-3 py-2 text-right"><button onClick={() => removeLine(l.key)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <FormField label="Suppliers to Request Quotes From" required>
          <div className="relative">
            <Input value={supplierSearch} onChange={(e) => setSupplierSearch(e.target.value)} placeholder="Search supplier by name… (add 2+)" />
            {supplierResults && supplierResults.docs.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                {supplierResults.docs.map((s) => (
                  <button key={s._id} onClick={() => addSupplier(s)} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                    <div className="text-sm font-semibold text-slate-800">{s.name}</div>
                    <div className="text-[11px] text-slate-400">{s.supplierId}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
          {suppliers.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {suppliers.map((s) => (
                <Badge key={s._id} tone="indigo" className="!py-1 !px-2 flex items-center gap-1">
                  {s.name}
                  <button onClick={() => removeSupplier(s._id)}><X className="h-3 w-3" /></button>
                </Badge>
              ))}
            </div>
          )}
        </FormField>

        <FormField label="Expected Date">
          <Input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
        </FormField>
        <FormField label="Notes">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes for this RFQ" />
        </FormField>
      </div>
    </Drawer>
  );
};

export default RFQFormDrawer;
