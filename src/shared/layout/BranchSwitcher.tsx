import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Check, ChevronDown } from 'lucide-react';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import * as branchApi from '@/features/branch/api/branch.api';
import * as userApi from '@/features/user/api/user.api';
import { Role } from '@/shared/types';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';

/**
 * Displays the active branch in the top header and lets Owners switch
 * branches in-place without a full page reload, invalidating all cached
 * React Query data so the current page immediately reflects the new branch.
 */
export const BranchSwitcher: React.FC = () => {
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((s) => s.currentUser);
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const setActiveBranchId = useSessionStore((s) => s.setActiveBranchId);
  const setCurrentUser = useSessionStore((s) => s.setCurrentUser);

  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const isOwner = currentUser?.role === Role.OWNER;

  const { data: branches = [] } = useQuery({
    queryKey: ['branches'],
    queryFn: branchApi.listBranches,
    enabled: !!currentUser,
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeBranches = branches.filter((b) => b.isActive);
  const currentBranch = branches.find((b) => b._id === activeBranchId) ?? activeBranches[0];

  if (!currentBranch) return null;

  const handleSelect = async (branchId: string, name: string) => {
    if (branchId === activeBranchId || switching) {
      setOpen(false);
      return;
    }
    setSwitching(true);
    try {
      await userApi.switchActiveBranch(branchId);
      setActiveBranchId(branchId);
      if (currentUser) setCurrentUser({ ...currentUser, activeBranchId: branchId });
      await queryClient.invalidateQueries();
      toast.success(`Switched to ${name}`);
      setOpen(false);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not switch branch.'));
    } finally {
      setSwitching(false);
    }
  };

  const canSwitch = isOwner && activeBranches.length > 1;

  return (
    <div className="relative min-w-0" ref={ref}>
      <button
        type="button"
        onClick={() => canSwitch && setOpen((o) => !o)}
        disabled={switching}
        title={canSwitch ? 'Switch active branch' : currentBranch.name}
        className={`flex h-9 items-center gap-1.5 rounded-lg border px-2 sm:px-2.5 text-xs font-semibold transition-colors max-w-[96px] sm:max-w-[150px] lg:max-w-[190px] ${
          canSwitch ? 'hover:bg-[var(--subtle)] cursor-pointer' : 'cursor-default'
        }`}
        style={{ borderColor: 'var(--border-soft)', color: 'var(--body)', background: 'var(--subtle)' }}
      >
        <Building2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--indigo-600)' }} />
        <span className="truncate">{currentBranch.name}</span>
        {canSwitch && <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />}
      </button>

      {open && canSwitch && (
        <div
          className="fixed left-3 right-3 top-[60px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-60 rounded-xl border shadow-xl overflow-hidden z-50 py-1"
          style={{ background: 'var(--surface)', borderColor: 'var(--border-soft)' }}
        >
          <div className="px-3 py-1.5 border-b text-[10px] font-bold uppercase tracking-wider" style={{ borderColor: 'var(--border-soft)', color: 'var(--faint)' }}>
            Switch Branch
          </div>
          <div className="max-h-64 overflow-y-auto py-1">
            {activeBranches.map((b) => {
              const selected = b._id === activeBranchId;
              return (
                <button
                  key={b._id}
                  type="button"
                  onClick={() => handleSelect(b._id, b.name)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--subtle)]"
                  style={{ color: selected ? 'var(--indigo-600)' : 'var(--body)', fontWeight: selected ? 600 : 500 }}
                >
                  <div className="min-w-0">
                    <div className="truncate">{b.name}</div>
                    <div className="text-[10px] capitalize" style={{ color: 'var(--faint)' }}>
                      {b.type}
                    </div>
                  </div>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default BranchSwitcher;
