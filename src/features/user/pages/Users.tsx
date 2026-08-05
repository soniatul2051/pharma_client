import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, ShieldCheck, RotateCcw, KeyRound } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { RowActionsMenu } from '@/shared/ui/RowActionsMenu';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { usePermission } from '@/shared/lib/usePermission';
import { ROLE_LABELS, type User } from '@/shared/types';
import * as userApi from '../api/user.api';
import { UserFormDrawer } from './UserFormDrawer';
import { AssignPermissionsModal } from '../components/AssignPermissionsModal';
import { ResetPasswordModal } from '../components/ResetPasswordModal';

export const Users: React.FC = () => {
  const [formUser, setFormUser] = useState<User | null | undefined>(undefined);
  const [permissionsUser, setPermissionsUser] = useState<User | null>(null);
  const [passwordUser, setPasswordUser] = useState<User | null>(null);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);
  const { hasPermission } = usePermission();
  const canCreate = hasPermission('user_management', 'create');
  const canUpdate = hasPermission('user_management', 'update');
  const canDelete = hasPermission('user_management', 'delete');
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

  const handleReactivate = async (id: string) => {
    setReactivatingId(id);
    try {
      await userApi.updateUser(id, { isActive: true });
      toast.success('User reactivated');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not reactivate user.'));
    } finally {
      setReactivatingId(null);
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
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <RowActionsMenu
            actions={[
              ...(canUpdate ? [{ label: 'Edit', icon: <Pencil className="w-3.5 h-3.5" />, onClick: () => setFormUser(u) }] : []),
              { label: 'Assign Permissions', icon: <ShieldCheck className="w-3.5 h-3.5" />, onClick: () => setPermissionsUser(u) },
              ...(canUpdate ? [{ label: 'Reset Password', icon: <KeyRound className="w-3.5 h-3.5" />, onClick: () => setPasswordUser(u) }] : []),
              ...(canUpdate && !u.isActive
                ? [{ label: 'Reactivate', icon: <RotateCcw className="w-3.5 h-3.5" />, onClick: () => handleReactivate(u._id), variant: 'success' as const, disabled: reactivatingId === u._id }]
                : []),
              ...(canDelete && u.isActive
                ? [{ label: 'Deactivate', icon: <Trash2 className="w-3.5 h-3.5" />, onClick: () => handleDeactivate(u._id), variant: 'danger' as const, disabled: deactivatingId === u._id }]
                : []),
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Users" subtitle="Staff accounts, roles, and branch assignment" actions={canCreate && <Button icon={Plus} onClick={() => setFormUser(null)}>Add Staff Member</Button>} />
      <DataTable columns={columns} data={users ?? []} rowKey={(u) => u._id} loading={isLoading} emptyTitle="No staff yet" emptyMessage="Add staff accounts to give them access to PharmaCore." />
      {formUser !== undefined && (
        <UserFormDrawer user={formUser} onClose={() => setFormUser(undefined)} onSaved={() => { setFormUser(undefined); refetch(); }} />
      )}
      {permissionsUser && (
        <AssignPermissionsModal user={permissionsUser} onClose={() => setPermissionsUser(null)} />
      )}
      {passwordUser && (
        <ResetPasswordModal user={passwordUser} onClose={() => setPasswordUser(null)} />
      )}
    </div>
  );
};

export default Users;
