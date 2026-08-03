import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { Customer } from '@/shared/types';
import * as customerApi from '../api/customer.api';
import type { CreateCustomerInput } from '../api/customer.api';

const emptyForm: CreateCustomerInput = {
  name: '',
  phone: '',
  email: '',
  address: { addressLine: '', city: '', state: '', stateCode: '', pinCode: '' },
  dob: '',
  anniversaryDate: '',
  referralCode: '',
};

interface Props {
  customer?: Customer | null;
  onClose: () => void;
  onSaved: () => void;
}

export const CustomerFormDrawer: React.FC<Props> = ({ customer, onClose, onSaved }) => {
  const [form, setForm] = useState<CreateCustomerInput>(
    customer
      ? {
          name: customer.name,
          phone: customer.phone,
          email: customer.email ?? '',
          address: customer.address ?? { addressLine: '', city: '', state: '', stateCode: '', pinCode: '' },
          dob: customer.dob?.slice(0, 10) ?? '',
          anniversaryDate: customer.anniversaryDate?.slice(0, 10) ?? '',
        }
      : emptyForm,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const setField = <K extends keyof CreateCustomerInput>(key: K, value: CreateCustomerInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setAddress = (key: keyof NonNullable<CreateCustomerInput['address']>, value: string) =>
    setForm((f) => ({ ...f, address: { ...f.address, [key]: value } }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      // dob/anniversaryDate/referralCode are @IsDateString()/@IsOptional() on the
      // backend — class-validator's IsOptional only skips undefined, not '', so
      // an empty string from an untouched date input fails validation.
      const payload = {
        ...form,
        email: form.email || undefined,
        dob: form.dob || undefined,
        anniversaryDate: form.anniversaryDate || undefined,
        referralCode: form.referralCode || undefined,
      };

      if (customer) {
        const { phone: _phone, referralCode: _referralCode, ...updatePayload } = payload;
        await customerApi.updateCustomer(customer._id, updatePayload);
        toast.success('Customer updated');
      } else {
        await customerApi.createCustomer(payload);
        toast.success('Customer created');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save customer.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={customer ? 'Edit Customer' : 'Add Customer'}
      subtitle={customer ? customer.customerId : 'Auto-assigned a customer ID on save'}
      onClose={onClose}
      widthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>
            {customer ? 'Save Changes' : 'Create Customer'}
          </Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Full Name" required>
            <Input required value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="Ramesh Kumar" />
          </FormField>
          <FormField label="Phone Number" required hint={customer ? "Can't be changed after creation" : undefined}>
            <Input
              required
              disabled={!!customer}
              value={form.phone}
              onChange={(e) => setField('phone', e.target.value)}
              placeholder="9900990099"
            />
          </FormField>
        </div>

        <FormField label="Email">
          <Input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} placeholder="ramesh@example.com" />
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label="Date of Birth">
            <Input type="date" value={form.dob} onChange={(e) => setField('dob', e.target.value)} />
          </FormField>
          <FormField label="Anniversary Date">
            <Input type="date" value={form.anniversaryDate} onChange={(e) => setField('anniversaryDate', e.target.value)} />
          </FormField>
        </div>

        <FormField label="Address Line">
          <Input value={form.address?.addressLine} onChange={(e) => setAddress('addressLine', e.target.value)} placeholder="12 MG Road" />
        </FormField>

        <div className="grid grid-cols-3 gap-3">
          <FormField label="City">
            <Input value={form.address?.city} onChange={(e) => setAddress('city', e.target.value)} />
          </FormField>
          <FormField label="State">
            <Input value={form.address?.state} onChange={(e) => setAddress('state', e.target.value)} />
          </FormField>
          <FormField label="Pin Code">
            <Input value={form.address?.pinCode} onChange={(e) => setAddress('pinCode', e.target.value)} />
          </FormField>
        </div>

        {!customer && (
          <FormField label="Referral Code" hint="Another customer's ID (e.g. CUS0001) if they referred this customer">
            <Input value={form.referralCode} onChange={(e) => setField('referralCode', e.target.value)} placeholder="CUS0001" />
          </FormField>
        )}
      </form>
    </Drawer>
  );
};

export default CustomerFormDrawer;
