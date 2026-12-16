import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { ScheduleType, SCHEDULE_LABELS, type Medicine } from '@/shared/types';
import * as medicineApi from '../api/medicine.api';
import type { CreateMedicineInput } from '../api/medicine.api';

const emptyForm: CreateMedicineInput = {
  name: '',
  genericName: '',
  manufacturer: '',
  category: '',
  unit: 'strip',
  hsnCode: '',
  gstPercent: 12,
  scheduleType: ScheduleType.OTC,
  isColdChain: false,
  lowStockThreshold: 10,
  maxStockLevel: undefined,
  expiryAlertDays: 90,
  rackLocation: '',
  barcode: '',
  wholesalePrice: undefined,
  wholesaleMinQty: undefined,
};

interface Props {
  medicine?: Medicine | null;
  /** Prefills name/HSN/GST% when creating (e.g. from a bill-import row) — ignored when editing. */
  initialName?: string;
  initialHsnCode?: string;
  initialGstPercent?: number;
  onClose: () => void;
  onSaved: (saved: Medicine) => void;
}

export const MedicineFormDrawer: React.FC<Props> = ({
  medicine,
  initialName,
  initialHsnCode,
  initialGstPercent,
  onClose,
  onSaved,
}) => {
  const [form, setForm] = useState<CreateMedicineInput>(
    medicine
      ? {
          name: medicine.name,
          genericName: medicine.genericName ?? '',
          manufacturer: medicine.manufacturer ?? '',
          category: medicine.category ?? '',
          unit: medicine.unit,
          hsnCode: medicine.hsnCode ?? '',
          gstPercent: medicine.gstPercent,
          scheduleType: medicine.scheduleType,
          isColdChain: medicine.isColdChain,
          coldChainMinTemp: medicine.coldChainMinTemp,
          coldChainMaxTemp: medicine.coldChainMaxTemp,
          lowStockThreshold: medicine.lowStockThreshold,
          maxStockLevel: medicine.maxStockLevel,
          expiryAlertDays: medicine.expiryAlertDays,
          rackLocation: medicine.rackLocation ?? '',
          barcode: medicine.barcode ?? '',
          wholesalePrice: medicine.wholesalePrice,
          wholesaleMinQty: medicine.wholesaleMinQty,
        }
      : {
          ...emptyForm,
          name: initialName ?? '',
          hsnCode: initialHsnCode ?? emptyForm.hsnCode,
          gstPercent: initialGstPercent ?? emptyForm.gstPercent,
        },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof CreateMedicineInput>(key: K, value: CreateMedicineInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      let saved: Medicine;
      if (medicine) {
        saved = await medicineApi.updateMedicine(medicine._id, form);
        toast.success('Medicine updated');
      } else {
        saved = await medicineApi.createMedicine(form);
        toast.success('Medicine created');
      }
      onSaved(saved);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save medicine.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={medicine ? 'Edit Medicine' : 'Add Medicine'}
      subtitle={medicine ? medicine.medicineId : 'Master record shared across all branches'}
      onClose={onClose}
      widthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>
            {medicine ? 'Save Changes' : 'Create Medicine'}
          </Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Medicine Name" required>
          <Input required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Paracetamol 500mg" />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Generic / Salt Name">
            <Input value={form.genericName} onChange={(e) => set('genericName', e.target.value)} placeholder="Paracetamol" />
          </FormField>
          <FormField label="Manufacturer">
            <Input value={form.manufacturer} onChange={(e) => set('manufacturer', e.target.value)} placeholder="Cipla" />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Category">
            <Input value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="Analgesic" />
          </FormField>
          <FormField label="Unit">
            <Select value={form.unit} onChange={(e) => set('unit', e.target.value)}>
              {['strip', 'bottle', 'tube', 'vial', 'box', 'piece'].map((u) => (
                <option key={u} value={u}>
                  {u.charAt(0).toUpperCase() + u.slice(1)}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="HSN Code">
            <Input value={form.hsnCode} onChange={(e) => set('hsnCode', e.target.value)} placeholder="3004" />
          </FormField>
          <FormField label="GST %" required>
            <Input
              type="number"
              min={0}
              required
              value={form.gstPercent}
              onChange={(e) => set('gstPercent', Number(e.target.value))}
            />
          </FormField>
        </div>

        <FormField label="Schedule Classification" required>
          <Select value={form.scheduleType} onChange={(e) => set('scheduleType', e.target.value as ScheduleType)}>
            {Object.values(ScheduleType).map((s) => (
              <option key={s} value={s}>
                {SCHEDULE_LABELS[s]}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Low Stock Threshold" hint="Alert when total stock falls at/below this">
            <Input
              type="number"
              min={0}
              value={form.lowStockThreshold}
              onChange={(e) => set('lowStockThreshold', Number(e.target.value))}
            />
          </FormField>
          <FormField label="Max Stock Level" hint="Optional — overstock alert when total stock exceeds this">
            <Input
              type="number"
              min={0}
              value={form.maxStockLevel ?? ''}
              onChange={(e) => set('maxStockLevel', e.target.value === '' ? undefined : Number(e.target.value))}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Expiry Alert (days)" hint="Alert when a batch is within N days of expiry">
            <Input
              type="number"
              min={1}
              value={form.expiryAlertDays}
              onChange={(e) => set('expiryAlertDays', Number(e.target.value))}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Default Rack Location">
            <Input value={form.rackLocation} onChange={(e) => set('rackLocation', e.target.value)} placeholder="A1-04" />
          </FormField>
          <FormField label="Barcode">
            <Input value={form.barcode} onChange={(e) => set('barcode', e.target.value)} placeholder="8901234567890" />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Wholesale Price" hint="Per-unit price for wholesale invoices at/above the qty below">
            <Input
              type="number"
              min={0}
              value={form.wholesalePrice ?? ''}
              onChange={(e) => set('wholesalePrice', e.target.value === '' ? undefined : Number(e.target.value))}
            />
          </FormField>
          <FormField label="Wholesale Min Qty">
            <Input
              type="number"
              min={1}
              value={form.wholesaleMinQty ?? ''}
              onChange={(e) => set('wholesaleMinQty', e.target.value === '' ? undefined : Number(e.target.value))}
            />
          </FormField>
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isColdChain}
            onChange={(e) => set('isColdChain', e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>
            <span className="block text-xs font-semibold text-slate-700">Cold-chain item</span>
            <span className="block text-[10.5px] text-slate-400">Requires temperature-monitored storage (vaccines, insulin, etc.)</span>
          </span>
        </label>

        {form.isColdChain && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Min Temp (°C)">
              <Input
                type="number"
                value={form.coldChainMinTemp ?? ''}
                onChange={(e) => set('coldChainMinTemp', e.target.value === '' ? undefined : Number(e.target.value))}
              />
            </FormField>
            <FormField label="Max Temp (°C)">
              <Input
                type="number"
                value={form.coldChainMaxTemp ?? ''}
                onChange={(e) => set('coldChainMaxTemp', e.target.value === '' ? undefined : Number(e.target.value))}
              />
            </FormField>
          </div>
        )}
      </form>
    </Drawer>
  );
};

export default MedicineFormDrawer;
