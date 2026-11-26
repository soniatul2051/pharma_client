import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { SchemeType, type Scheme, type SchemeSlab } from '@/shared/types';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as schemeApi from '../api/scheme.api';

type Scope = 'medicine' | 'category';

interface Props {
  scheme?: Scheme | null;
  onClose: () => void;
  onSaved: () => void;
}

export const SchemeFormDrawer: React.FC<Props> = ({ scheme, onClose, onSaved }) => {
  const [name, setName] = useState(scheme?.name ?? '');
  const [type, setType] = useState<SchemeType>(scheme?.type ?? SchemeType.BUY_X_GET_Y);
  const [scope, setScope] = useState<Scope>(scheme?.category ? 'category' : 'medicine');
  const [medSearch, setMedSearch] = useState('');
  const [medicineId, setMedicineId] = useState(
    scheme?.medicineId ? (typeof scheme.medicineId === 'string' ? scheme.medicineId : scheme.medicineId._id) : '',
  );
  const [medicineLabel, setMedicineLabel] = useState(
    scheme?.medicineId && typeof scheme.medicineId !== 'string' ? scheme.medicineId.name : '',
  );
  const [category, setCategory] = useState(scheme?.category ?? '');
  const [buyQty, setBuyQty] = useState(scheme?.buyQty ?? 1);
  const [freeQty, setFreeQty] = useState(scheme?.freeQty ?? 1);
  const [slabs, setSlabs] = useState<SchemeSlab[]>(scheme?.slabs?.length ? scheme.slabs : [{ minQty: 5, discountPct: 5 }]);
  const [startDate, setStartDate] = useState(scheme?.startDate?.split('T')[0] ?? '');
  const [endDate, setEndDate] = useState(scheme?.endDate?.split('T')[0] ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { data: medResults } = useQuery({
    queryKey: ['scheme-medicine-search', medSearch],
    queryFn: () => medicineApi.listMedicines({ search: medSearch, limit: 8 }),
    enabled: medSearch.trim().length >= 2,
  });

  const updateSlab = (i: number, patch: Partial<SchemeSlab>) =>
    setSlabs((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const addSlab = () => setSlabs((prev) => [...prev, { minQty: 1, discountPct: 0 }]);
  const removeSlab = (i: number) => setSlabs((prev) => prev.filter((_, idx) => idx !== i));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scope === 'medicine' && !medicineId) { setError('Search and select a medicine.'); return; }
    if (scope === 'category' && !category.trim()) { setError('Enter a category.'); return; }
    setError('');
    setSaving(true);
    try {
      const payload = {
        name,
        type,
        medicineId: scope === 'medicine' ? medicineId : undefined,
        category: scope === 'category' ? category.trim() : undefined,
        buyQty: type === SchemeType.BUY_X_GET_Y ? buyQty : undefined,
        freeQty: type === SchemeType.BUY_X_GET_Y ? freeQty : undefined,
        slabs: type === SchemeType.SLAB_DISCOUNT ? slabs : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      };
      if (scheme) {
        await schemeApi.updateScheme(scheme._id, payload);
        toast.success('Scheme updated');
      } else {
        await schemeApi.createScheme(payload);
        toast.success('Scheme created');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save scheme.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={scheme ? 'Edit Scheme' : 'New Scheme'}
      subtitle="Buy-X-get-Y or quantity-slab discount, applied automatically at billing"
      onClose={onClose}
      widthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{scheme ? 'Save Changes' : 'Create Scheme'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Scheme Name" required>
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Monsoon Combo Offer" />
        </FormField>

        <FormField label="Scheme Type" required>
          <Select value={type} onChange={(e) => setType(e.target.value as SchemeType)} disabled={!!scheme}>
            <option value={SchemeType.BUY_X_GET_Y}>Buy X, Get Y Free</option>
            <option value={SchemeType.SLAB_DISCOUNT}>Quantity Slab Discount</option>
          </Select>
        </FormField>

        <FormField label="Applies To" required>
          <div className="flex gap-2 mb-2">
            <button type="button" onClick={() => setScope('medicine')} disabled={!!scheme} className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${scope === 'medicine' ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'bg-white border-slate-200 text-slate-500'}`}>
              One Medicine
            </button>
            <button type="button" onClick={() => setScope('category')} disabled={!!scheme} className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${scope === 'category' ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'bg-white border-slate-200 text-slate-500'}`}>
              Whole Category
            </button>
          </div>
          {scope === 'medicine' ? (
            <div className="relative">
              <Input
                value={medicineId ? medicineLabel : medSearch}
                onChange={(e) => { setMedSearch(e.target.value); setMedicineId(''); setMedicineLabel(''); }}
                placeholder="Search medicine…"
                disabled={!!scheme}
              />
              {!medicineId && medResults && medResults.docs.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                  {medResults.docs.map((m) => (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() => { setMedicineId(m._id); setMedicineLabel(m.name); setMedSearch(''); }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0"
                    >
                      <div className="text-sm font-semibold text-slate-800">{m.name}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Analgesic" disabled={!!scheme} />
          )}
        </FormField>

        {type === SchemeType.BUY_X_GET_Y ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Buy Quantity" required>
              <Input type="number" min={1} required value={buyQty} onChange={(e) => setBuyQty(Number(e.target.value))} />
            </FormField>
            <FormField label="Free Quantity" required>
              <Input type="number" min={1} required value={freeQty} onChange={(e) => setFreeQty(Number(e.target.value))} />
            </FormField>
          </div>
        ) : (
          <FormField label="Quantity Slabs" required hint="e.g. 5+ units = 5% off, 10+ units = 10% off">
            <div className="space-y-2">
              {slabs.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input type="number" min={1} placeholder="Min Qty" value={s.minQty} onChange={(e) => updateSlab(i, { minQty: Number(e.target.value) })} className="flex-1" />
                  <Input type="number" min={0} max={100} placeholder="Discount %" value={s.discountPct} onChange={(e) => updateSlab(i, { discountPct: Number(e.target.value) })} className="flex-1" />
                  {slabs.length > 1 && (
                    <button type="button" onClick={() => removeSlab(i)} className="text-slate-400 hover:text-rose-600 shrink-0">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
              <button type="button" onClick={addSlab} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                <Plus className="h-3.5 w-3.5" /> Add slab
              </button>
            </div>
          </FormField>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Start Date" hint="Optional — leave blank to start immediately">
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </FormField>
          <FormField label="End Date" hint="Optional — leave blank for no expiry">
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </FormField>
        </div>
      </form>
    </Drawer>
  );
};

export default SchemeFormDrawer;
