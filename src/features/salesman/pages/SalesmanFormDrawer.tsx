import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { Salesman } from '@/shared/types';
import * as userApi from '@/features/user/api/user.api';
import * as salesmanApi from '../api/salesman.api';
import { refId } from '@/shared/lib/refs';

interface Props {
  salesman?: Salesman | null;
  onClose: () => void;
  onSaved: () => void;
}

export const SalesmanFormDrawer: React.FC<Props> = ({ salesman, onClose, onSaved }) => {
  const [userId, setUserId] = useState(salesman ? refId(salesman.userId) : '');
  const [commissionRulePct, setCommissionRulePct] = useState(salesman?.commissionRulePct ?? 2);
  const [assignedRoute, setAssignedRoute] = useState(salesman?.assignedRoute ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { data: users } = useQuery({ queryKey: ['users'], queryFn: userApi.listUsers });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) { setError('Select a staff user.'); return; }
    setError('');
    setSaving(true);
    try {
      if (salesman) {
        await salesmanApi.updateSalesman(salesman._id, { commissionRulePct, assignedRoute: assignedRoute || undefined });
        toast.success('Salesman updated');
      } else {
        await salesmanApi.createSalesman({ userId, commissionRulePct, assignedRoute: assignedRoute || undefined });
        toast.success('Salesman registered');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save salesman.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={salesman ? 'Edit Salesman' : 'Register Salesman'}
      subtitle="FR-7.2 — tracks commission per invoice they're credited with"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{salesman ? 'Save Changes' : 'Register Salesman'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Staff User" required>
          <Select value={userId} onChange={(e) => setUserId(e.target.value)} disabled={!!salesman}>
            <option value="">Select…</option>
            {users?.map((u) => (
              <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
            ))}
          </Select>
        </FormField>
        <FormField label="Commission %" required hint="Percentage of grand total credited on each invoice they're assigned to">
          <Input type="number" min={0} max={100} step={0.5} required value={commissionRulePct} onChange={(e) => setCommissionRulePct(Number(e.target.value))} />
        </FormField>
        <FormField label="Assigned Route" hint="Optional — for beat/route planning">
          <Input value={assignedRoute} onChange={(e) => setAssignedRoute(e.target.value)} placeholder="North Zone" />
        </FormField>
      </form>
    </Drawer>
  );
};

export default SalesmanFormDrawer;
