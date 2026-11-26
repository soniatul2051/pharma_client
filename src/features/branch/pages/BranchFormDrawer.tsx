import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { BranchType, type Branch } from '@/shared/types';
import * as branchApi from '../api/branch.api';
import type { CreateBranchInput } from '../api/branch.api';

const emptyForm: CreateBranchInput = {
  name: '',
  type: BranchType.RETAIL,
  gstin: '',
  address: { addressLine: '', city: '', state: '', stateCode: '', pinCode: '' },
  phone: '',
};

export const BranchFormDrawer: React.FC<{ branch?: Branch | null; onClose: () => void; onSaved: () => void }> = ({ branch, onClose, onSaved }) => {
  const [form, setForm] = useState<CreateBranchInput>(
    branch
      ? { name: branch.name, type: branch.type, gstin: branch.gstin ?? '', address: branch.address ?? {}, phone: branch.phone ?? '' }
      : emptyForm,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof CreateBranchInput>(key: K, value: CreateBranchInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setAddress = (key: string, value: string) => setForm((f) => ({ ...f, address: { ...f.address, [key]: value } }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { ...form, gstin: form.gstin || undefined, phone: form.phone || undefined };
      if (branch) {
        await branchApi.updateBranch(branch._id, payload);
        toast.success('Branch updated');
      } else {
        await branchApi.createBranch(payload);
        toast.success('Branch created');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save branch.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={branch ? 'Edit Branch' : 'Add Branch'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{branch ? 'Save Changes' : 'Create Branch'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Branch Name" required>
          <Input required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Downtown Branch" />
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Type">
            <Select value={form.type} onChange={(e) => set('type', e.target.value as BranchType)}>
              {Object.values(BranchType).map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </FormField>
          <FormField label="Phone">
            <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </FormField>
        </div>
        <FormField label="GSTIN">
          <Input value={form.gstin} onChange={(e) => set('gstin', e.target.value)} />
        </FormField>
        <FormField label="Address Line">
          <Input value={form.address?.addressLine} onChange={(e) => setAddress('addressLine', e.target.value)} />
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FormField label="City"><Input value={form.address?.city} onChange={(e) => setAddress('city', e.target.value)} /></FormField>
          <FormField label="State"><Input value={form.address?.state} onChange={(e) => setAddress('state', e.target.value)} /></FormField>
          <FormField label="Pin Code"><Input value={form.address?.pinCode} onChange={(e) => setAddress('pinCode', e.target.value)} /></FormField>
        </div>
      </form>
    </Drawer>
  );
};

export default BranchFormDrawer;
