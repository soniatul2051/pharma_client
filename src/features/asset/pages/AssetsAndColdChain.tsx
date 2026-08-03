import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Package, Snowflake } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { refLabel } from '@/shared/lib/refs';
import type { Asset, ColdChainLog } from '@/shared/types';
import * as assetApi from '../api/asset.api';
import { AssetFormDrawer } from './AssetFormDrawer';

type Tab = 'assets' | 'cold-chain';

export const AssetsAndColdChain: React.FC = () => {
  const [tab, setTab] = useState<Tab>('assets');
  const [showForm, setShowForm] = useState(false);

  const { data: assets, isLoading: assetsLoading, refetch } = useQuery({
    queryKey: ['assets'],
    queryFn: () => assetApi.listAssets(),
    enabled: tab === 'assets',
  });

  const { data: logs, isLoading: logsLoading } = useQuery({
    queryKey: ['cold-chain-logs'],
    queryFn: () => assetApi.listColdChainLogs(),
    enabled: tab === 'cold-chain',
  });

  const columns: Column<Asset>[] = [
    { key: 'name', header: 'Asset', render: (a) => <div className="font-semibold text-slate-800 flex items-center gap-1.5">{a.name}{a.isColdChainUnit && <Snowflake className="h-3.5 w-3.5 text-sky-500" />}</div> },
    { key: 'type', header: 'Type', render: (a) => a.type },
    { key: 'maintenance', header: 'Maintenance', render: (a) => a.maintenanceSchedule || '—' },
    { key: 'next', header: 'Next Maintenance', render: (a) => a.nextMaintenanceDate ? new Date(a.nextMaintenanceDate).toLocaleDateString('en-IN') : '—' },
    { key: 'status', header: 'Status', render: (a) => <Badge tone={a.isActive ? 'emerald' : 'slate'}>{a.isActive ? 'Active' : 'Inactive'}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Assets & Cold-Chain"
        subtitle="Equipment register, maintenance schedule, and cold-chain temperature monitoring"
        actions={tab === 'assets' ? <Button icon={Plus} onClick={() => setShowForm(true)}>Register Asset</Button> : undefined}
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
        {([['assets', 'Assets', Package], ['cold-chain', 'Cold-Chain Log', Snowflake]] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
              tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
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

      {showForm && <AssetFormDrawer onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); refetch(); }} />}
    </div>
  );
};

export default AssetsAndColdChain;
