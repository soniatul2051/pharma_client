import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, FileText } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { openBlobInNewTab } from '@/shared/ui/ExportMenu';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { Role, StockTransferStatus, type StockTransfer } from '@/shared/types';
import * as branchApi from '@/features/branch/api/branch.api';
import * as stockTransferApi from '../api/stockTransfer.api';
import { StockTransferFormDrawer } from './StockTransferFormDrawer';

const APPROVE_ROLES: string[] = [Role.OWNER, Role.SUPER_ADMIN, Role.ADMIN];
const MANAGE_ROLES: string[] = [...APPROVE_ROLES, Role.INVENTORY_MANAGER];

export const StockTransfers: React.FC = () => {
  const currentUser = useSessionStore((s) => s.currentUser);
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: branchApi.listBranches });
  const branchName = (id: string) => branches?.find((b) => b._id === id)?.name ?? '—';

  const { data: transfers, isLoading } = useQuery({
    queryKey: ['stock-transfers'],
    queryFn: () => stockTransferApi.listTransfers(),
  });

  const canApprove = currentUser ? APPROVE_ROLES.includes(currentUser.role) : false;
  const canManage = currentUser ? MANAGE_ROLES.includes(currentUser.role) : false;
  const [printingId, setPrintingId] = useState<string | null>(null);

  const handlePrintDispatchNote = async (id: string) => {
    setPrintingId(id);
    try {
      const blob = await stockTransferApi.getTransferDispatchNote(id);
      openBlobInNewTab(blob);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate dispatch note.'));
    } finally {
      setPrintingId(null);
    }
  };

  const runAction = async (id: string, action: (id: string) => Promise<StockTransfer>, successMsg: string) => {
    setActingId(id);
    try {
      await action(id);
      toast.success(successMsg);
      queryClient.invalidateQueries({ queryKey: ['stock-transfers'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Action failed.'));
    } finally {
      setActingId(null);
    }
  };

  const columns: Column<StockTransfer>[] = [
    {
      key: 'transferNo',
      header: 'Transfer',
      render: (t) => (
        <div>
          <div className="font-semibold text-slate-800">{t.transferNo}</div>
          <div className="text-[11px] text-slate-400">{new Date(t.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
        </div>
      ),
    },
    { key: 'route', header: 'Route', render: (t) => `${branchName(t.fromBranchId)} → ${branchName(t.toBranchId)}` },
    { key: 'items', header: 'Items', render: (t) => t.items.length },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      key: 'actions',
      header: '',
      render: (t) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          {(t.status === StockTransferStatus.DISPATCHED || t.status === StockTransferStatus.RECEIVED) && (
            <button
              disabled={printingId === t._id}
              onClick={() => handlePrintDispatchNote(t._id)}
              className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700 disabled:opacity-50"
              title="Print delivery challan"
            >
              <FileText className="h-3.5 w-3.5" /> Challan
            </button>
          )}
          {t.status === StockTransferStatus.REQUESTED && canApprove && (
            <>
              <button disabled={actingId === t._id} onClick={() => runAction(t._id, stockTransferApi.approveTransfer, 'Transfer approved')} className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 disabled:opacity-50">Approve</button>
              <button disabled={actingId === t._id} onClick={() => runAction(t._id, stockTransferApi.rejectTransfer, 'Transfer rejected')} className="text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50">Reject</button>
            </>
          )}
          {t.status === StockTransferStatus.APPROVED && canManage && (
            <button disabled={actingId === t._id} onClick={() => runAction(t._id, stockTransferApi.dispatchTransfer, 'Transfer dispatched')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50">Dispatch</button>
          )}
          {t.status === StockTransferStatus.DISPATCHED && canManage && (
            <button disabled={actingId === t._id} onClick={() => runAction(t._id, stockTransferApi.receiveTransfer, 'Transfer received')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50">Receive</button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Stock Transfers"
        subtitle="Inter-branch transfer: request → approve → dispatch → receive"
        actions={<Button icon={Plus} onClick={() => setShowForm(true)}>Request Transfer</Button>}
      />

      <DataTable
        columns={columns}
        data={transfers ?? []}
        rowKey={(t) => t._id}
        loading={isLoading}
        emptyTitle="No stock transfers yet"
        emptyMessage="Request a transfer to move stock between branches."
      />

      {showForm && (
        <StockTransferFormDrawer
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            queryClient.invalidateQueries({ queryKey: ['stock-transfers'] });
          }}
        />
      )}
    </div>
  );
};

export default StockTransfers;
