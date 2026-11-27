import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { PasswordInput } from '@/shared/ui/PasswordInput';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { Role, ROLE_LABELS, type User } from '@/shared/types';
import * as branchApi from '@/features/branch/api/branch.api';
import * as userApi from '../api/user.api';

export const UserFormDrawer: React.FC<{ user?: User | null; onClose: () => void; onSaved: () => void }> = ({ user, onClose, onSaved }) => {
  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: branchApi.listBranches });

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>(user?.role ?? Role.PHARMACIST);
  const [branchIds, setBranchIds] = useState<string[]>(user?.branchIds ?? []);
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [joiningDate, setJoiningDate] = useState(user?.joiningDate ? user.joiningDate.slice(0, 10) : '');
  const [basic, setBasic] = useState(String(user?.salaryStructure?.basic ?? ''));
  const [hra, setHra] = useState(String(user?.salaryStructure?.hra ?? ''));
  const [allowances, setAllowances] = useState(String(user?.salaryStructure?.allowances ?? ''));
  const [deductions, setDeductions] = useState(String(user?.salaryStructure?.deductions ?? ''));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleBranch = (id: string) => setBranchIds((prev) => (prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]));

  const salaryStructure = {
    basic: Number(basic) || 0,
    hra: Number(hra) || 0,
    allowances: Number(allowances) || 0,
    deductions: Number(deductions) || 0,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (user) {
        await userApi.updateUser(user._id, {
          name,
          email,
          role,
          branchIds,
          isActive,
          joiningDate: joiningDate || undefined,
          salaryStructure,
        });
        toast.success('User updated');
      } else {
        await userApi.createUser({
          name,
          email,
          phone: phone || undefined,
          password,
          role,
          branchIds,
          joiningDate: joiningDate || undefined,
          salaryStructure,
        });
        toast.success('User created');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save user.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={user ? 'Edit Staff Member' : 'Add Staff Member'}
      onClose={onClose}
      widthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{user ? 'Save Changes' : 'Create User'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Full Name" required><Input required value={name} onChange={(e) => setName(e.target.value)} /></FormField>
          <FormField label="Email" required><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></FormField>
        </div>
        {!user && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Phone"><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></FormField>
            <FormField label="Password" required><PasswordInput required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></FormField>
          </div>
        )}
        <FormField label="Role" required>
          <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {Object.values(Role).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </Select>
        </FormField>
        <FormField label="Branches" required>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {branches?.map((b) => (
              <label key={b._id} className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input type="checkbox" checked={branchIds.includes(b._id)} onChange={() => toggleBranch(b._id)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
                <span className="text-xs font-semibold text-slate-700">{b.name}</span>
              </label>
            ))}
          </div>
        </FormField>
        <FormField label="Joining Date">
          <Input type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} />
        </FormField>
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-700">Salary Structure</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Basic"><Input type="number" min={0} value={basic} onChange={(e) => setBasic(e.target.value)} /></FormField>
            <FormField label="HRA"><Input type="number" min={0} value={hra} onChange={(e) => setHra(e.target.value)} /></FormField>
            <FormField label="Allowances"><Input type="number" min={0} value={allowances} onChange={(e) => setAllowances(e.target.value)} /></FormField>
            <FormField label="Deductions"><Input type="number" min={0} value={deductions} onChange={(e) => setDeductions(e.target.value)} /></FormField>
          </div>
        </div>
        {user && (
          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              <span className="block text-xs font-semibold text-slate-700">Account Active</span>
              <span className="block text-[10.5px] text-slate-400">Uncheck to deactivate, check to reactivate a deactivated account.</span>
            </span>
          </label>
        )}
      </form>
    </Drawer>
  );
};

export default UserFormDrawer;
