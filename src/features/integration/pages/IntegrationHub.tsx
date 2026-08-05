import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Network, AlertTriangle } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { SyncConnection, SyncConflictEntry } from '@/shared/types';
import * as integrationApi from '../api/integration.api';
import { NewConnectionModal } from './NewConnectionModal';
import { ConnectionDetailDrawer } from './ConnectionDetailDrawer';

type Tab = 'connections' | 'conflicts';

const currency = (n: unknown) => (typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : String(n ?? '—'));

export const IntegrationHub: React.FC = () => {
  const [tab, setTab] = useState<Tab>('connections');
  const [showNew, setShowNew] = useState(false);
  const [detailFor, setDetailFor] = useState<SyncConnection | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: connections, isLoading, refetch } = useQuery({
    queryKey: ['integration-connections'],
    queryFn: integrationApi.listConnections,
    enabled: tab === 'connections',
  });

  const { data: conflicts, isLoading: conflictsLoading, refetch: refetchConflicts } = useQuery({
    queryKey: ['integration-conflicts'],
    queryFn: () => integrationApi.listConflicts('pending'),
    enabled: tab === 'conflicts',
  });

  const handleResolve = async (conflict: SyncConflictEntry, resolution: 'kept_external' | 'kept_internal') => {
    setResolvingId(conflict._id);
    try {
      await integrationApi.resolveConflict(conflict._id, resolution);
      toast.success('Conflict resolved');
      refetchConflicts();
      queryClient.invalidateQueries({ queryKey: ['medicines'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not resolve this conflict.'));
    } finally {
      setResolvingId(null);
    }
  };

  const columns: Column<SyncConnection>[] = [
    {
      key: 'name',
      header: 'Connection',
      render: (c) => (
        <div>
          <div className="font-semibold text-slate-800">{c.name}</div>
          <div className="text-[11px] text-slate-400 uppercase">{c.systemType}</div>
        </div>
      ),
    },
    { key: 'connectorType', header: 'Connector', render: (c) => <Badge tone="sky">{c.connectorType}</Badge> },
    { key: 'status', header: 'Status', render: (c) => <Badge tone={c.status === 'active' ? 'emerald' : c.status === 'error' ? 'rose' : 'slate'}>{c.status}</Badge> },
    { key: 'lastSyncedAt', header: 'Last Synced', render: (c) => c.lastSyncedAt ? new Date(c.lastSyncedAt).toLocaleString('en-IN') : 'Never' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Integration Hub"
        subtitle="Sync with Marg ERP 9+, MargBooks, Tally, Busy, Vyapar, or any other system your business already uses"
        actions={tab === 'connections' ? <Button icon={Plus} onClick={() => setShowNew(true)}>Connect a System</Button> : undefined}
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
        {([['connections', 'Connections', Network], ['conflicts', 'Conflicts', AlertTriangle]] as const).map(([key, label, Icon]) => (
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

      {tab === 'connections' && (
        <DataTable
          columns={columns}
          data={connections ?? []}
          rowKey={(c) => c._id}
          loading={isLoading}
          emptyTitle="No connections yet"
          emptyMessage="Connect Marg ERP, Tally, Busy, Vyapar, or another system to start syncing data."
          onRowClick={(c) => setDetailFor(c)}
        />
      )}

      {tab === 'conflicts' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Entity', 'External Value', 'Detected', ''].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {conflictsLoading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !conflicts || conflicts.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">No pending conflicts.</td></tr>
                ) : (
                  conflicts.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800 capitalize">{c.entityType}</div>
                        <div className="text-[11px] text-slate-400">{c.externalId}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {(c.externalValue as any)?.name ?? currency((c.externalValue as any)?.mrp)}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{new Date(c.detectedAt).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button size="sm" variant="secondary" loading={resolvingId === c._id} onClick={() => handleResolve(c, 'kept_internal')}>Keep PharmaCore</Button>
                          <Button size="sm" loading={resolvingId === c._id} onClick={() => handleResolve(c, 'kept_external')}>Use External</Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showNew && (
        <NewConnectionModal
          onClose={() => setShowNew(false)}
          onCreated={() => { setShowNew(false); refetch(); }}
        />
      )}

      {detailFor && <ConnectionDetailDrawer connection={detailFor} onClose={() => setDetailFor(null)} />}
    </div>
  );
};

export default IntegrationHub;
