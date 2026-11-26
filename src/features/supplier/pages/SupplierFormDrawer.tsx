import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { SupplierType, SUPPLIER_TYPE_LABELS, type Supplier } from '@/shared/types';
import * as supplierApi from '../api/supplier.api';
import type { CreateSupplierInput } from '../api/supplier.api';

const emptyForm: CreateSupplierInput = {
  name: '',
  brandName: '',
  supplierType: undefined,
  phone: '',
  alternateNumber: '',
  email: '',
  website: '',
  gstin: '',
  panNumber: '',
  address: { addressLine: '', city: '', state: '', pinCode: '' },
  paymentTermsDays: 30,
  notes: '',
};

export const SupplierFormDrawer: React.FC<{ supplier?: Supplier | null; onClose: () => void; onSaved: () => void }> = ({
  supplier,
  onClose,
  onSaved,
}) => {
  const [form, setForm] = useState<CreateSupplierInput>(
    supplier
      ? {
          name: supplier.name,
          brandName: supplier.brandName ?? '',
          supplierType: supplier.supplierType,
          phone: supplier.phone ?? '',
          alternateNumber: supplier.alternateNumber ?? '',
          email: supplier.email ?? '',
          website: supplier.website ?? '',
          gstin: supplier.gstin ?? '',
          panNumber: supplier.panNumber ?? '',
          address: supplier.address ?? { addressLine: '', city: '', state: '', pinCode: '' },
          paymentTermsDays: supplier.paymentTermsDays,
          notes: supplier.notes ?? '',
        }
      : emptyForm,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof CreateSupplierInput>(key: K, value: CreateSupplierInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setAddress = (key: keyof NonNullable<CreateSupplierInput['address']>, value: string) =>
    setForm((f) => ({ ...f, address: { ...f.address, [key]: value } }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        brandName: form.brandName || undefined,
        supplierType: form.supplierType || undefined,
        phone: form.phone || undefined,
        alternateNumber: form.alternateNumber || undefined,
        email: form.email || undefined,
        website: form.website || undefined,
        gstin: form.gstin || undefined,
        panNumber: form.panNumber || undefined,
        notes: form.notes || undefined,
      };
      if (supplier) {
        await supplierApi.updateSupplier(supplier._id, payload);
        toast.success('Supplier updated');
      } else {
        await supplierApi.createSupplier(payload);
        toast.success('Supplier created');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save supplier.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={supplier ? 'Edit Supplier' : 'Add Supplier'}
      subtitle={supplier ? supplier.supplierId : 'Auto-assigned a supplier ID on save'}
      onClose={onClose}
      widthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{supplier ? 'Save Changes' : 'Create Supplier'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Supplier Name" required>
            <Input required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="MedSupply Distributors" />
          </FormField>
          <FormField label="Brand Name">
            <Input value={form.brandName} onChange={(e) => set('brandName', e.target.value)} placeholder="Optional trading name" />
          </FormField>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Supplier Type">
            <Select value={form.supplierType ?? ''} onChange={(e) => set('supplierType', (e.target.value || undefined) as CreateSupplierInput['supplierType'])}>
              <option value="">Select type…</option>
              {Object.values(SupplierType).map((t) => (
                <option key={t} value={t}>{SUPPLIER_TYPE_LABELS[t]}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Payment Terms (days)">
            <Input type="number" min={0} value={form.paymentTermsDays} onChange={(e) => set('paymentTermsDays', Number(e.target.value))} />
          </FormField>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Phone">
            <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="9900990099" />
          </FormField>
          <FormField label="Alternate Number">
            <Input value={form.alternateNumber} onChange={(e) => set('alternateNumber', e.target.value)} placeholder="—" />
          </FormField>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Email">
            <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="orders@medsupply.com" />
          </FormField>
          <FormField label="Website">
            <Input type="url" value={form.website} onChange={(e) => set('website', e.target.value)} placeholder="https://..." />
          </FormField>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="GSTIN">
            <Input value={form.gstin} onChange={(e) => set('gstin', e.target.value.toUpperCase())} placeholder="29ABCDE1234F1Z5" />
          </FormField>
          <FormField label="PAN Number">
            <Input value={form.panNumber} onChange={(e) => set('panNumber', e.target.value.toUpperCase())} placeholder="AAAAA0000A" />
          </FormField>
        </div>
        <FormField label="Address Line">
          <Input value={form.address?.addressLine} onChange={(e) => setAddress('addressLine', e.target.value)} />
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FormField label="City"><Input value={form.address?.city} onChange={(e) => setAddress('city', e.target.value)} /></FormField>
          <FormField label="State"><Input value={form.address?.state} onChange={(e) => setAddress('state', e.target.value)} /></FormField>
          <FormField label="Pin Code"><Input value={form.address?.pinCode} onChange={(e) => setAddress('pinCode', e.target.value)} /></FormField>
        </div>
        <FormField label="Notes">
          <Textarea rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Internal remarks about this supplier…" />
        </FormField>
      </form>
    </Drawer>
  );
};

export default SupplierFormDrawer;
