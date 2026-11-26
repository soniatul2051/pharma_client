import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { TaxApplicableTo, TaxClass, TaxType, type TaxRate } from '@/shared/types';
import * as taxApi from '../../api/tax.api';

const APPLIES_TO_LABELS: Record<TaxApplicableTo, string> = {
  [TaxApplicableTo.ALL]: 'All',
  [TaxApplicableTo.SALE_INVOICE]: 'Sale Invoice',
  [TaxApplicableTo.PURCHASE_ORDER]: 'Purchase Order',
  [TaxApplicableTo.INVENTORY]: 'Inventory',
};

interface Props {
  initial?: TaxRate;
  onClose: () => void;
  onSaved: () => void;
}

export const TaxRateFormDrawer: React.FC<Props> = ({ initial, onClose, onSaved }) => {
  const isEdit = !!initial;
  const [name, setName] = useState(initial?.name ?? '');
  const [code, setCode] = useState(initial?.code ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [taxClass, setTaxClass] = useState<TaxClass>(initial?.taxClass ?? TaxClass.GST);
  const [taxType, setTaxType] = useState<TaxType>(initial?.taxType ?? TaxType.EXCLUSIVE);
  const [rate, setRate] = useState(initial?.rate ?? 0);
  const [components, setComponents] = useState(initial?.components ?? []);
  const [hsnCode, setHsnCode] = useState(initial?.hsnCode ?? '');
  const [sacCode, setSacCode] = useState(initial?.sacCode ?? '');
  const [isDefault, setIsDefault] = useState(initial?.isDefault ?? false);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [appliesTo, setAppliesTo] = useState<TaxApplicableTo[]>(initial?.appliesTo ?? [TaxApplicableTo.ALL]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleAppliesTo = (val: TaxApplicableTo) =>
    setAppliesTo((prev) => {
      const next = prev.includes(val) ? prev.filter((v) => v !== val) : [...prev, val];
      return next.length ? next : [TaxApplicableTo.ALL];
    });

  const autoFillComponents = (cls: TaxClass, r: number) => {
    if (cls === TaxClass.GST) setComponents([{ name: 'CGST', rate: r / 2 }, { name: 'SGST', rate: r / 2 }]);
    else if (cls === TaxClass.IGST) setComponents([{ name: 'IGST', rate: r }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (components.length) {
      const sum = components.reduce((s, c) => s + Number(c.rate), 0);
      if (Math.abs(sum - rate) > 0.01) {
        setError(`Components sum to ${sum}%, but the headline rate is ${rate}%.`);
        return;
      }
    }
    setError('');
    setSaving(true);
    try {
      const payload = {
        name, code: code.toUpperCase(), description: description || undefined, taxClass, taxType, rate,
        components: components.filter((c) => c.name), hsnCode: hsnCode || undefined, sacCode: sacCode || undefined,
        isDefault, isActive, appliesTo,
      };
      if (isEdit) {
        const { code: _code, ...rest } = payload;
        await taxApi.updateTaxRate(initial!._id, rest);
        toast.success('Tax rate updated.');
      } else {
        await taxApi.createTaxRate(payload);
        toast.success('Tax rate created.');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save tax rate.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={isEdit ? 'Edit Tax Rate' : 'New Tax Rate'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{isEdit ? 'Save Changes' : 'Create Tax Rate'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Tax Name" required>
            <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. GST 18%" />
          </FormField>
          <FormField label="Tax Code" required hint={isEdit ? 'Cannot be changed' : undefined}>
            <Input required disabled={isEdit} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="GST18" className="uppercase" />
          </FormField>
        </div>

        <FormField label="Description">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Optional description" />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Tax Class" required>
            <Select
              value={taxClass}
              onChange={(e) => { const v = e.target.value as TaxClass; setTaxClass(v); autoFillComponents(v, rate); }}
            >
              {Object.values(TaxClass).map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </FormField>
          <FormField label="Tax Type">
            <Select value={taxType} onChange={(e) => setTaxType(e.target.value as TaxType)}>
              <option value={TaxType.EXCLUSIVE}>Exclusive (added on top)</option>
              <option value={TaxType.INCLUSIVE}>Inclusive (inside price)</option>
            </Select>
          </FormField>
        </div>

        <FormField label="Tax Rate (%)" required>
          <Input
            type="number" min={0} max={100} step={0.01} required value={rate}
            onChange={(e) => { const r = parseFloat(e.target.value) || 0; setRate(r); autoFillComponents(taxClass, r); }}
          />
        </FormField>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Tax Components</span>
            <button type="button" onClick={() => setComponents((p) => [...p, { name: '', rate: 0 }])} className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
              <Plus className="h-3 w-3" /> Add
            </button>
          </div>
          {components.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Auto-generated from tax class and rate on save.</p>
          ) : (
            <div className="space-y-2">
              {components.map((c, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <Input
                    value={c.name} placeholder="Name (e.g. CGST)" className="flex-1 uppercase"
                    onChange={(e) => setComponents((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                  />
                  <Input
                    type="number" min={0} max={100} step={0.01} value={c.rate} className="w-24"
                    onChange={(e) => setComponents((p) => p.map((x, i) => (i === idx ? { ...x, rate: parseFloat(e.target.value) || 0 } : x)))}
                  />
                  <button type="button" onClick={() => setComponents((p) => p.filter((_, i) => i !== idx))} className="shrink-0 h-8 w-8 rounded-lg bg-red-50 text-red-500 flex items-center justify-center">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="HSN Code" hint="For goods">
            <Input value={hsnCode} onChange={(e) => setHsnCode(e.target.value)} placeholder="e.g. 3004" className="font-mono" />
          </FormField>
          <FormField label="SAC Code" hint="For services">
            <Input value={sacCode} onChange={(e) => setSacCode(e.target.value)} placeholder="e.g. 998314" className="font-mono" />
          </FormField>
        </div>

        <div>
          <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Applies To</span>
          <div className="flex flex-wrap gap-1.5">
            {Object.values(TaxApplicableTo).map((val) => {
              const selected = appliesTo.includes(val);
              return (
                <button
                  key={val} type="button" onClick={() => toggleAppliesTo(val)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${selected ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-slate-50 text-slate-600'}`}
                >
                  {APPLIES_TO_LABELS[val]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-5">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
            Set as Default
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
            Active
          </label>
        </div>
      </form>
    </Drawer>
  );
};

export default TaxRateFormDrawer;
