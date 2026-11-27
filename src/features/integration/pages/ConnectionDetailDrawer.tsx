import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, RefreshCw } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { SyncDirection, SyncOwner, SyncConnectorType, type SyncConnection, type CdmEntityType } from '@/shared/types';
import * as integrationApi from '../api/integration.api';
import { ImportFileModal } from './ImportFileModal';

const ENTITY_LABELS: Record<string, string> = { item: 'Medicine / Item', customer: 'Customer' };
const DIRECTION_LABELS: Record<SyncDirection, string> = { [SyncDirection.INBOUND]: 'Inbound (external → PharmaCore)', [SyncDirection.OUTBOUND]: 'Outbound (PharmaCore → external)', [SyncDirection.TWO_WAY]: 'Two-way' };
const OWNER_LABELS: Record<SyncOwner, string> = { [SyncOwner.EXTERNAL]: 'External system wins', [SyncOwner.PHARMACORE]: 'PharmaCore wins' };

const PolicyRow: React.FC<{ connectionId: string; entityType: CdmEntityType; policy?: { direction: SyncDirection; ownerSystem: SyncOwner; autoResolve: boolean } }> = ({ connectionId, entityType, policy }) => {
  const [direction, setDirection] = useState(policy?.direction ?? SyncDirection.INBOUND);
  const [ownerSystem, setOwnerSystem] = useState(policy?.ownerSystem ?? SyncOwner.EXTERNAL);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await integrationApi.setPolicy(connectionId, { entityType, direction, ownerSystem, autoResolve: true });
      toast.success(`Policy saved for ${ENTITY_LABELS[entityType]}`);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save policy.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_1.4fr_auto] gap-2 items-center py-2 border-b border-slate-100 last:border-0">
      <span className="text-xs font-semibold text-slate-700">{ENTITY_LABELS[entityType]}</span>
      <Select value={direction} onChange={(e) => setDirection(e.target.value as SyncDirection)} className="text-xs py-1.5!">
        {Object.values(SyncDirection).map((d) => <option key={d} value={d}>{DIRECTION_LABELS[d]}</option>)}
      </Select>
      <Select value={ownerSystem} onChange={(e) => setOwnerSystem(e.target.value as SyncOwner)} className="text-xs py-1.5!">
        {Object.values(SyncOwner).map((o) => <option key={o} value={o}>{OWNER_LABELS[o]}</option>)}
      </Select>
      <Button size="sm" variant="secondary" onClick={handleSave} loading={saving}>Save</Button>
    </div>
  );
};

export const ConnectionDetailDrawer: React.FC<{ connection: SyncConnection; onClose: () => void }> = ({ connection: initialConnection, onClose }) => {
  const [connection, setConnection] = useState(initialConnection);
  const [importOpen, setImportOpen] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const queryClient = useQueryClient();

  const { data: status, refetch: refetchStatus } = useQuery({
    queryKey: ['integration-status', connection._id],
    queryFn: () => integrationApi.getConnectionStatus(connection._id),
  });

  const handleRegeneratePairingCode = async () => {
    setRegenerating(true);
    try {
      const updated = await integrationApi.regeneratePairingCode(connection._id);
      setConnection(updated);
      toast.success('New pairing code generated');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate a new pairing code.'));
    } finally {
      setRegenerating(false);
    }
  };
  const { data: policies } = useQuery({
    queryKey: ['integration-policies', connection._id],
    queryFn: () => integrationApi.listPolicies(connection._id),
  });
  const { data: logs } = useQuery({
    queryKey: ['integration-logs', connection._id],
    queryFn: () => integrationApi.getConnectionLogs(connection._id),
  });

  const policyFor = (entityType: CdmEntityType) => policies?.find((p) => p.entityType === entityType);

  return (
    <>
      <Drawer title={connection.name} subtitle={`${connection.systemType} · ${connection.connectorType}`} onClose={onClose} widthClass="max-w-2xl">
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Status', value: status?.status ?? '—' },
              { label: 'Records Synced', value: status?.recordCount ?? 0 },
              { label: 'Errors', value: status?.errorCount ?? 0 },
              { label: 'Pending Conflicts', value: status?.pendingConflicts ?? 0 },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-3">
                <div className="text-lg font-extrabold text-slate-800">{s.value}</div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {connection.connectorType === 'fileDrop' && (
            <div className="flex justify-end">
              <Button icon={Upload} size="sm" onClick={() => setImportOpen(true)}>Import File</Button>
            </div>
          )}

          {connection.connectorType === SyncConnectorType.LOCAL_AGENT && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Local Agent Pairing Code</h3>
              <div className="flex items-center justify-between gap-2 bg-slate-900 rounded-xl px-4 py-3">
                <span className="text-lg font-mono font-bold tracking-[0.15em] text-white">{connection.pairingCode ?? '—'}</span>
                <Button size="sm" variant="secondary" icon={RefreshCw} loading={regenerating} onClick={handleRegeneratePairingCode}>
                  Reissue
                </Button>
              </div>
              <p className="text-[10.5px] text-slate-400">Enter this code in the downloadable PharmaCore Local Agent to link it to this connection.</p>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Sync Policy per Entity Type</h3>
            <PolicyRow connectionId={connection._id} entityType="item" policy={policyFor('item')} />
            <PolicyRow connectionId={connection._id} entityType="customer" policy={policyFor('customer')} />
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Recent Sync Activity</h3>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {!logs || logs.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">No sync activity yet.</p>
                ) : (
                  logs.map((l) => (
                    <div key={l._id} className="flex items-center justify-between px-3 py-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-700">{ENTITY_LABELS[l.entityType] ?? l.entityType}</span>
                        <span className="text-slate-400 ml-2">{l.outcome}</span>
                      </div>
                      <Badge tone={l.action === 'error' || l.action === 'conflict' ? 'rose' : l.action === 'skip' ? 'slate' : 'emerald'}>{l.action}</Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </Drawer>

      {importOpen && (
        <ImportFileModal
          connectionId={connection._id}
          onClose={() => setImportOpen(false)}
          onImported={() => {
            refetchStatus();
            queryClient.invalidateQueries({ queryKey: ['integration-logs', connection._id] });
            queryClient.invalidateQueries({ queryKey: ['medicines'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
          }}
        />
      )}
    </>
  );
};

export default ConnectionDetailDrawer;
