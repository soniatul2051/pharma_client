import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { ROLE_LABELS, type User } from '@/shared/types';
import * as userApi from '../api/user.api';
import { UserFormDrawer } from './UserFormDrawer';

export const Users: React.FC = () => {
  const [formUser, setFormUser] = useState<User | null | undefined>(undefined);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);
  const { data: users, isLoading, refetch } = useQuery({ queryKey: ['users-for-hr'], queryFn: userApi.listUsers });

  const handleDeactivate = async (id: string) => {
    setDeactivatingId(id);
    try {
      await userApi.deactivateUser(id);
      toast.success('User deactivated');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not deactivate user.'));
    } finally {
      setDeactivatingId(null);
    }
  };

  const columns: Column<User>[] = [
    { key: 'name', header: 'Staff', render: (u) => <div><div className="font-semibold text-slate-800">{u.name}</div><div className="text-[11px] text-slate-400">{u.email}</div></div> },
    { key: 'role', header: 'Role', render: (u) => <Badge tone="indigo">{ROLE_LABELS[u.role]}</Badge> },
    { key: 'branches', header: 'Branches', render: (u) => u.branchIds.length },
    { key: 'status', header: 'Status', render: (u) => <Badge tone={u.isActive ? 'emerald' : 'slate'}>{u.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      key: 'actions',
      header: '',
      render: (u) => (
        <div className="flex items-center justify-end gap-3" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => setFormUser(u)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">Edit</button>
          {u.isActive && (
            <button disabled={deactivatingId === u._id} onClick={() => handleDeactivate(u._id)} className="text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50">Deactivate</button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Users" subtitle="Staff accounts, roles, and branch assignment" actions={<Button icon={Plus} onClick={() => setFormUser(null)}>Add Staff Member</Button>} />
      <DataTable columns={columns} data={users ?? []} rowKey={(u) => u._id} loading={isLoading} emptyTitle="No staff yet" emptyMessage="Add staff accounts to give them access to PharmaCore." />
      {formUser !== undefined && (
        <UserFormDrawer user={formUser} onClose={() => setFormUser(undefined)} onSaved={() => { setFormUser(undefined); refetch(); }} />
      )}
    </div>
  );
};

export default Users;
