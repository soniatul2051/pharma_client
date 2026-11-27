import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Package, Snowflake, Pencil, ShieldAlert } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { RowActionsMenu } from '@/shared/ui/RowActionsMenu';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { refLabel } from '@/shared/lib/refs';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Asset, ColdChainLog, ExcursionBatch } from '@/shared/types';
import * as assetApi from '../api/asset.api';
import { AssetFormDrawer } from './AssetFormDrawer';

type Tab = 'assets' | 'cold-chain' | 'pending-review';

export const AssetsAndColdChain: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [tab, setTab] = useState<Tab>('assets');
  const [formAsset, setFormAsset] = useState<Asset | null | undefined>(undefined);

  const { data: assets, isLoading: assetsLoading, refetch } = useQuery({
    queryKey: ['assets', activeBranchId],
    queryFn: () => assetApi.listAssets(activeBranchId ?? undefined),
    enabled: tab === 'assets',
  });

  const handleToggleActive = async (asset: Asset) => {
    try {
      await assetApi.updateAsset(asset._id, { isActive: !asset.isActive });
      toast.success(asset.isActive ? 'Asset deactivated' : 'Asset reactivated');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update this asset.'));
    }
  };

  const { data: logs, isLoading: logsLoading } = useQuery({
    queryKey: ['cold-chain-logs'],
    queryFn: () => assetApi.listColdChainLogs(),
    enabled: tab === 'cold-chain',
  });

  const {
    data: excursionBatches,
    isLoading: excursionsLoading,
    refetch: refetchExcursions,
  } = useQuery({
    queryKey: ['cold-chain-excursions', activeBranchId],
    queryFn: () => assetApi.listExcursionBatches(activeBranchId ?? undefined),
  });

  const [clearingBatch, setClearingBatch] = useState<ExcursionBatch | null>(null);
  const [clearing, setClearing] = useState(false);

  const handleClearExcursion = async () => {
    if (!clearingBatch) return;
    setClearing(true);
    try {
      await assetApi.clearExcursion(clearingBatch._id);
      toast.success('Excursion cleared — batch is sellable again.');
      setClearingBatch(null);
      refetchExcursions();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not clear this excursion.'));
    } finally {
      setClearing(false);
    }
  };

  const columns: Column<Asset>[] = [
    { key: 'name', header: 'Asset', render: (a) => <div className="font-semibold text-slate-800 flex items-center gap-1.5">{a.name}{a.isColdChainUnit && <Snowflake className="h-3.5 w-3.5 text-sky-500" />}</div> },
    { key: 'type', header: 'Type', render: (a) => a.type },
    { key: 'maintenance', header: 'Maintenance', render: (a) => a.maintenanceSchedule || '—' },
    { key: 'next', header: 'Next Maintenance', render: (a) => a.nextMaintenanceDate ? new Date(a.nextMaintenanceDate).toLocaleDateString('en-IN') : '—' },
    { key: 'status', header: 'Status', render: (a) => <Badge tone={a.isActive ? 'emerald' : 'slate'}>{a.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      key: 'actions',
      header: '',
      render: (a) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setFormAsset(a)}
            title="Edit"
            className="p-1.5 rounded-md border transition hover:opacity-85"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--body)' }}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <RowActionsMenu
            actions={[
              {
                label: a.isActive ? 'Deactivate' : 'Reactivate',
                icon: <Package className="w-3.5 h-3.5" />,
                onClick: () => handleToggleActive(a),
                variant: a.isActive ? 'danger' : 'success',
              },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Assets & Cold-Chain"
        subtitle="Equipment register, maintenance schedule, and cold-chain temperature monitoring"
        actions={tab === 'assets' ? <Button icon={Plus} onClick={() => setFormAsset(null)}>Register Asset</Button> : undefined}
      />

      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200">
        {(
          [
            ['assets', 'Assets', Package],
            ['cold-chain', 'Cold-Chain Log', Snowflake],
            ['pending-review', 'Pending Review', ShieldAlert],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
              tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
            {key === 'pending-review' && !!excursionBatches?.length && (
              <span className="ml-0.5 inline-flex items-center justify-center min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                {excursionBatches.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === 'assets' && (
        <DataTable columns={columns} data={assets ?? []} rowKey={(a) => a._id} loading={assetsLoading} emptyTitle="No assets registered" emptyMessage="Register equipment to track maintenance schedules." />
      )}

      {tab === 'cold-chain' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Timestamp', 'Medicine', 'Temperature', 'Status'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logsLoading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !logs || logs.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10"><EmptyState icon={Snowflake} title="No readings logged" message="IoT temperature readings for cold-chain batches will show up here." /></td></tr>
                ) : (
                  logs.map((l: ColdChainLog) => (
                    <tr key={l._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 text-slate-600">{new Date(l.timestamp).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{refLabel(l.medicineId)}</td>
                      <td className="px-4 py-3 text-slate-600">{l.temperature}°C</td>
                      <td className="px-4 py-3">
                        {l.withinRange ? <Badge tone="emerald">Within Range</Badge> : <Badge tone="rose">Out of Range — Blocked</Badge>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'pending-review' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Batch No.', 'Medicine', 'Branch', 'Expiry', 'Qty', 'Flagged', ''].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {excursionsLoading ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !excursionBatches || excursionBatches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10">
                      <EmptyState icon={ShieldAlert} title="No batches pending review" message="Any cold-chain batch with a logged temperature excursion, blocked from sale, will show up here for Admin review." />
                    </td>
                  </tr>
                ) : (
                  excursionBatches.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-semibold text-slate-700">{b.batchNo}</td>
                      <td className="px-4 py-3 text-slate-600">{refLabel(b.medicineId)}</td>
                      <td className="px-4 py-3 text-slate-600">{refLabel(b.branchId)}</td>
                      <td className="px-4 py-3 text-slate-600">{new Date(b.expiryDate).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3 text-slate-600">{b.quantity}</td>
                      <td className="px-4 py-3"><Badge tone="rose">Pending Admin Review</Badge></td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="secondary" onClick={() => setClearingBatch(b)}>Clear Excursion</Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formAsset !== undefined && (
        <AssetFormDrawer
          asset={formAsset}
          onClose={() => setFormAsset(undefined)}
          onSaved={() => { setFormAsset(undefined); refetch(); }}
        />
      )}

      {clearingBatch && (
        <ConfirmDialog
          title="Clear Temperature Excursion?"
          message={`Batch ${clearingBatch.batchNo} (${refLabel(clearingBatch.medicineId)}) will be unblocked and sellable again. Only do this after confirming the stock is still safe to dispense.`}
          confirmLabel="Clear Excursion"
          danger={false}
          loading={clearing}
          onConfirm={handleClearExcursion}
          onCancel={() => setClearingBatch(null)}
        />
      )}
    </div>
  );
};

export default AssetsAndColdChain;
