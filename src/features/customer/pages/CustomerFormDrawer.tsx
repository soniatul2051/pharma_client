import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { CustomerGender, CustomerSource, CUSTOMER_SOURCE_LABELS, type Customer } from '@/shared/types';
import * as customerApi from '../api/customer.api';
import type { CustomerInput } from '../api/customer.api';
import * as customerTypeApi from '../api/customerType.api';
import { refId } from '@/shared/lib/refs';

const emptyForm: CustomerInput = {
  name: '',
  phone: '',
  email: '',
  address: { addressLine: '', city: '', state: '', stateCode: '', pinCode: '' },
  dob: '',
  anniversaryDate: '',
  altPhone: '',
  whatsappNumber: '',
  altEmail: '',
  occupation: '',
  customerTypeId: '',
  documents: { gstNumber: '', panNumber: '', aadhaarNumber: '' },
  communicationPreferences: { email: true, sms: true, whatsapp: true },
  notes: '',
  referralCode: '',
  isWholesale: false,
};

interface Props {
  customer?: Customer | null;
  onClose: () => void;
  onSaved: () => void;
}

export const CustomerFormDrawer: React.FC<Props> = ({ customer, onClose, onSaved }) => {
  const [form, setForm] = useState<CustomerInput>(
    customer
      ? {
          name: customer.name,
          phone: customer.phone,
          email: customer.email ?? '',
          address: customer.address ?? { addressLine: '', city: '', state: '', stateCode: '', pinCode: '' },
          dob: customer.dob?.slice(0, 10) ?? '',
          anniversaryDate: customer.anniversaryDate?.slice(0, 10) ?? '',
          gender: customer.gender,
          altPhone: customer.altPhone ?? '',
          whatsappNumber: customer.whatsappNumber ?? '',
          altEmail: customer.altEmail ?? '',
          occupation: customer.occupation ?? '',
          customerTypeId: customer.customerTypeId ? refId(customer.customerTypeId) : '',
          source: customer.source,
          documents: customer.documents ?? { gstNumber: '', panNumber: '', aadhaarNumber: '' },
          communicationPreferences: customer.communicationPreferences ?? { email: true, sms: true, whatsapp: true },
          notes: customer.notes ?? '',
          isWholesale: customer.isWholesale,
          creditLimit: customer.creditLimit,
        }
      : emptyForm,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showNewType, setShowNewType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [creatingType, setCreatingType] = useState(false);

  const { data: types, refetch: refetchTypes } = useQuery({
    queryKey: ['customer-types'],
    queryFn: customerTypeApi.listCustomerTypes,
  });

  const setField = <K extends keyof CustomerInput>(key: K, value: CustomerInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setAddress = (key: keyof NonNullable<CustomerInput['address']>, value: string) =>
    setForm((f) => ({ ...f, address: { ...f.address, [key]: value } }));

  const setDocument = (key: keyof NonNullable<CustomerInput['documents']>, value: string) =>
    setForm((f) => ({ ...f, documents: { ...f.documents, [key]: value } }));

  const setCommPref = (key: keyof NonNullable<CustomerInput['communicationPreferences']>, value: boolean) =>
    setForm((f) => ({
      ...f,
      communicationPreferences: {
        email: f.communicationPreferences?.email ?? true,
        sms: f.communicationPreferences?.sms ?? true,
        whatsapp: f.communicationPreferences?.whatsapp ?? true,
        [key]: value,
      },
    }));

  const handleCreateType = async () => {
    if (!newTypeName.trim()) return;
    setCreatingType(true);
    try {
      const created = await customerTypeApi.createCustomerType({ name: newTypeName.trim() });
      await refetchTypes();
      setField('customerTypeId', created._id);
      setShowNewType(false);
      setNewTypeName('');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not create customer type.'));
    } finally {
      setCreatingType(false);
    }
  };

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
        altPhone: form.altPhone || undefined,
        whatsappNumber: form.whatsappNumber || undefined,
        altEmail: form.altEmail || undefined,
        occupation: form.occupation || undefined,
        customerTypeId: form.customerTypeId || undefined,
        notes: form.notes || undefined,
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
      widthClass="max-w-2xl"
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

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">Identity</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Full Name" required>
              <Input required value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="Ramesh Kumar" />
            </FormField>
            <FormField label="Phone Number" required hint={customer ? "Can't be changed after creation" : undefined}>
              <Input required disabled={!!customer} value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="9900990099" />
            </FormField>
            <FormField label="Gender">
              <Select value={form.gender ?? ''} onChange={(e) => setField('gender', (e.target.value || undefined) as CustomerInput['gender'])}>
                <option value="">Not specified</option>
                <option value={CustomerGender.MALE}>Male</option>
                <option value={CustomerGender.FEMALE}>Female</option>
                <option value={CustomerGender.OTHER}>Other</option>
              </Select>
            </FormField>
            <FormField label="Occupation">
              <Input value={form.occupation} onChange={(e) => setField('occupation', e.target.value)} placeholder="e.g. Teacher" />
            </FormField>
          </div>
        </div>

        <div>
          <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">Contact</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Email">
              <Input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} placeholder="ramesh@example.com" />
            </FormField>
            <FormField label="Alternate Email">
              <Input type="email" value={form.altEmail} onChange={(e) => setField('altEmail', e.target.value)} />
            </FormField>
            <FormField label="Alternate Phone">
              <Input value={form.altPhone} onChange={(e) => setField('altPhone', e.target.value)} />
            </FormField>
            <FormField label="WhatsApp Number" hint="If different from phone">
              <Input value={form.whatsappNumber} onChange={(e) => setField('whatsappNumber', e.target.value)} />
            </FormField>
          </div>
        </div>

        <div>
          <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">Marketing</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Customer Type">
              {showNewType ? (
                <div className="flex gap-1.5">
                  <Input autoFocus value={newTypeName} onChange={(e) => setNewTypeName(e.target.value)} placeholder="e.g. Corporate" className="flex-1" />
                  <Button type="button" size="sm" onClick={handleCreateType} loading={creatingType}>Add</Button>
                  <Button type="button" variant="secondary" size="sm" onClick={() => setShowNewType(false)}>×</Button>
                </div>
              ) : (
                <div className="flex gap-1.5">
                  <Select value={form.customerTypeId ?? ''} onChange={(e) => setField('customerTypeId', e.target.value)} className="flex-1">
                    <option value="">None</option>
                    {types?.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </Select>
                  <button type="button" onClick={() => setShowNewType(true)} title="New type" className="shrink-0 h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </FormField>
            <FormField label="Source">
              <Select value={form.source ?? ''} onChange={(e) => setField('source', (e.target.value || undefined) as CustomerInput['source'])}>
                <option value="">Not specified</option>
                {Object.values(CustomerSource).map((s) => <option key={s} value={s}>{CUSTOMER_SOURCE_LABELS[s]}</option>)}
              </Select>
            </FormField>
          </div>
          {!customer && (
            <div className="mt-3">
              <FormField label="Referral Code" hint="Another customer's ID (e.g. CUS0001) if they referred this customer">
                <Input value={form.referralCode} onChange={(e) => setField('referralCode', e.target.value)} placeholder="CUS0001" />
              </FormField>
            </div>
          )}
          <div className="flex items-center gap-4 mt-3">
            {(['email', 'sms', 'whatsapp'] as const).map((k) => (
              <label key={k} className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer capitalize">
                <input
                  type="checkbox"
                  checked={form.communicationPreferences?.[k] ?? true}
                  onChange={(e) => setCommPref(k, e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                />
                {k}
              </label>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">Documents</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="GSTIN">
              <Input value={form.documents?.gstNumber} onChange={(e) => setDocument('gstNumber', e.target.value.toUpperCase())} className="uppercase" />
            </FormField>
            <FormField label="PAN">
              <Input value={form.documents?.panNumber} onChange={(e) => setDocument('panNumber', e.target.value.toUpperCase())} className="uppercase" />
            </FormField>
            <FormField label="Aadhaar">
              <Input value={form.documents?.aadhaarNumber} onChange={(e) => setDocument('aadhaarNumber', e.target.value)} />
            </FormField>
          </div>
        </div>

        <div>
          <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">Wholesale / Distribution</h3>
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer mb-3">
            <input
              type="checkbox"
              checked={!!form.isWholesale}
              onChange={(e) => setField('isWholesale', e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
            <span className="text-xs font-semibold text-slate-700">Wholesale / sub-stockist account</span>
          </label>
          {form.isWholesale && (
            <FormField label="Credit Limit" hint="Leave blank for no cap. Further credit sale is blocked once outstanding due would exceed this.">
              <Input
                type="number"
                min={0}
                value={form.creditLimit ?? ''}
                onChange={(e) => setField('creditLimit', e.target.value === '' ? undefined : Number(e.target.value))}
              />
            </FormField>
          )}
        </div>

        <div>
          <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">Personal Dates</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Date of Birth">
              <Input type="date" value={form.dob} onChange={(e) => setField('dob', e.target.value)} />
            </FormField>
            <FormField label="Anniversary Date">
              <Input type="date" value={form.anniversaryDate} onChange={(e) => setField('anniversaryDate', e.target.value)} />
            </FormField>
          </div>
        </div>

        <div>
          <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">Address</h3>
          <FormField label="Address Line">
            <Input value={form.address?.addressLine} onChange={(e) => setAddress('addressLine', e.target.value)} placeholder="12 MG Road" />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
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
        </div>

        <FormField label="Notes" hint="Internal notes, not shown to the customer">
          <Textarea rows={2} value={form.notes} onChange={(e) => setField('notes', e.target.value)} placeholder="e.g. Prefers home delivery" />
        </FormField>
      </form>
    </Drawer>
  );
};

export default CustomerFormDrawer;
