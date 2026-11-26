import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Building2 } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { Role } from '@/shared/types';
import * as branchApi from '../api/branch.api';
import * as userApi from '@/features/user/api/user.api';
import { BranchFormDrawer } from './BranchFormDrawer';
import { BranchCard } from '../components/BranchCard';
import { BranchSummaryPanel } from '../components/BranchSummaryPanel';

/** Master-detail layout mirroring the reference app's Branches feature:
 *  a card list on the left drives a full identity + Enter/Edit/Activate +
 *  analytics panel on the right, instead of a flat data-grid table. */
export const Branches: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((s) => s.currentUser);
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const setActiveBranchId = useSessionStore((s) => s.setActiveBranchId);
  const setCurrentUser = useSessionStore((s) => s.setCurrentUser);
  const isOwner = currentUser?.role === Role.OWNER;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formBranch, setFormBranch] = useState<'new' | string | null>(null);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [togglingActive, setTogglingActive] = useState(false);

  const { data: branches, isLoading, refetch } = useQuery({ queryKey: ['branches'], queryFn: branchApi.listBranches });

  useEffect(() => {
    if (!selectedId && branches && branches.length > 0) setSelectedId(branches[0]._id);
  }, [branches, selectedId]);

  const selectedBranch = branches?.find((b) => b._id === selectedId) ?? null;
  const isMain = (id: string) => (branches ?? []).findIndex((b) => b._id === id) === 0;

  const handleEnterBranch = async (branchId: string, name: string) => {
    setSwitchingId(branchId);
    try {
      await userApi.switchActiveBranch(branchId);
      setActiveBranchId(branchId);
      if (currentUser) setCurrentUser({ ...currentUser, activeBranchId: branchId });
      await queryClient.invalidateQueries();
      toast.success(`Switched to ${name}`);
      navigate('/');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not switch branch.'));
    } finally {
      setSwitchingId(null);
    }
  };

  const handleToggleActive = async (branchId: string, isActive: boolean) => {
    setTogglingActive(true);
    try {
      await branchApi.updateBranch(branchId, { isActive: !isActive });
      toast.success(isActive ? 'Branch deactivated' : 'Branch activated');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update branch.'));
    } finally {
      setTogglingActive(false);
    }
  };

  const editTarget = formBranch === 'new' ? null : formBranch ? (branches ?? []).find((b) => b._id === formBranch) ?? null : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Branches"
        subtitle="Multi-branch operation and franchise administration"
        actions={<Button icon={Plus} onClick={() => setFormBranch('new')}>Add Branch</Button>}
      />

      {isLoading ? (
        <div className="p-10 text-center text-sm text-slate-400">Loading…</div>
      ) : !branches || branches.length === 0 ? (
        <EmptyState title="No branches yet" message="Add a branch to expand beyond your main location." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5 items-start">
          <div className="flex flex-col gap-2">
            {branches.map((b) => (
              <BranchCard
                key={b._id}
                branch={b}
                isMain={isMain(b._id)}
                isSelected={selectedId === b._id}
                onSelect={() => setSelectedId(b._id)}
              />
            ))}
          </div>

          <div className="min-w-0">
            {selectedBranch ? (
              <BranchSummaryPanel
                branch={selectedBranch}
                isMain={isMain(selectedBranch._id)}
                isCurrent={selectedBranch._id === activeBranchId}
                isOwner={isOwner}
                switching={switchingId === selectedBranch._id}
                onEnter={() => handleEnterBranch(selectedBranch._id, selectedBranch.name)}
                onEdit={() => setFormBranch(selectedBranch._id)}
                onToggleActive={() => handleToggleActive(selectedBranch._id, selectedBranch.isActive)}
                togglingActive={togglingActive}
              />
            ) : (
              <div className="flex items-center justify-center h-60 rounded-2xl border" style={{ borderColor: 'var(--border-soft)' }}>
                <div className="text-center" style={{ color: 'var(--faint)' }}>
                  <Building2 className="h-6 w-6 mx-auto mb-2" />
                  <p className="text-sm">Select a branch to view details</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {formBranch !== null && (
        <BranchFormDrawer
          branch={editTarget}
          onClose={() => setFormBranch(null)}
          onSaved={() => { setFormBranch(null); refetch(); }}
        />
      )}
    </div>
  );
};

export default Branches;
