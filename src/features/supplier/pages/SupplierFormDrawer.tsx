import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { Supplier } from '@/shared/types';
import * as supplierApi from '../api/supplier.api';
import type { CreateSupplierInput } from '../api/supplier.api';

const emptyForm: CreateSupplierInput = {
  name: '',
  phone: '',
  email: '',
  gstin: '',
  address: { addressLine: '', city: '', state: '', pinCode: '' },
  paymentTermsDays: 30,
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
          phone: supplier.phone ?? '',
          email: supplier.email ?? '',
          gstin: supplier.gstin ?? '',
          address: supplier.address ?? { addressLine: '', city: '', state: '', pinCode: '' },
          paymentTermsDays: supplier.paymentTermsDays,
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
      const payload = { ...form, phone: form.phone || undefined, email: form.email || undefined, gstin: form.gstin || undefined };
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
        <FormField label="Supplier Name" required>
          <Input required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="MedSupply Distributors" />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Phone">
            <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="9900990099" />
          </FormField>
          <FormField label="Email">
            <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="orders@medsupply.com" />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="GSTIN">
            <Input value={form.gstin} onChange={(e) => set('gstin', e.target.value)} placeholder="29ABCDE1234F1Z5" />
          </FormField>
          <FormField label="Payment Terms (days)">
            <Input type="number" min={0} value={form.paymentTermsDays} onChange={(e) => set('paymentTermsDays', Number(e.target.value))} />
          </FormField>
        </div>
        <FormField label="Address Line">
          <Input value={form.address?.addressLine} onChange={(e) => setAddress('addressLine', e.target.value)} />
        </FormField>
        <div className="grid grid-cols-3 gap-3">
          <FormField label="City"><Input value={form.address?.city} onChange={(e) => setAddress('city', e.target.value)} /></FormField>
          <FormField label="State"><Input value={form.address?.state} onChange={(e) => setAddress('state', e.target.value)} /></FormField>
          <FormField label="Pin Code"><Input value={form.address?.pinCode} onChange={(e) => setAddress('pinCode', e.target.value)} /></FormField>
        </div>
      </form>
    </Drawer>
  );
};

export default SupplierFormDrawer;
