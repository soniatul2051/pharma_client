import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import type { Branch } from '@/shared/types';
import * as branchApi from '../api/branch.api';
import { BranchFormDrawer } from './BranchFormDrawer';

export const Branches: React.FC = () => {
  const [formBranch, setFormBranch] = useState<Branch | null | undefined>(undefined);
  const { data: branches, isLoading, refetch } = useQuery({ queryKey: ['branches'], queryFn: branchApi.listBranches });

  const columns: Column<Branch>[] = [
    { key: 'name', header: 'Branch', render: (b) => <div className="font-semibold text-slate-800">{b.name}</div> },
    { key: 'type', header: 'Type', render: (b) => <Badge tone="slate">{b.type}</Badge> },
    { key: 'phone', header: 'Phone', render: (b) => b.phone || '—' },
    { key: 'gstin', header: 'GSTIN', render: (b) => b.gstin || '—' },
    { key: 'status', header: 'Status', render: (b) => <Badge tone={b.isActive ? 'emerald' : 'slate'}>{b.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      key: 'actions',
      header: '',
      render: (b) => <button onClick={(e) => { e.stopPropagation(); setFormBranch(b); }} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">Edit</button>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Branches" subtitle="Multi-branch operation and franchise administration" actions={<Button icon={Plus} onClick={() => setFormBranch(null)}>Add Branch</Button>} />
      <DataTable columns={columns} data={branches ?? []} rowKey={(b) => b._id} loading={isLoading} emptyTitle="No branches yet" emptyMessage="Add a branch to expand beyond your main location." />
      {formBranch !== undefined && (
        <BranchFormDrawer branch={formBranch} onClose={() => setFormBranch(undefined)} onSaved={() => { setFormBranch(undefined); refetch(); }} />
      )}
    </div>
  );
};

export default Branches;
