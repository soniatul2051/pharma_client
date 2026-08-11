import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Copy, Check } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { SyncSystemType, SyncConnectorType, type SyncConnection } from '@/shared/types';
import * as integrationApi from '../api/integration.api';

const SYSTEM_LABELS: Record<SyncSystemType, string> = {
  [SyncSystemType.MARG]: 'Marg ERP 9+',
  [SyncSystemType.MARGBOOKS]: 'MargBooks',
  [SyncSystemType.TALLY]: 'Tally',
  [SyncSystemType.BUSY]: 'Busy',
  [SyncSystemType.VYAPAR]: 'Vyapar',
  [SyncSystemType.OTHER]: 'Other',
};

const CONNECTOR_LABELS: Record<SyncConnectorType, string> = {
  [SyncConnectorType.API_NATIVE]: 'API-native (has a REST API/webhooks)',
  [SyncConnectorType.LOCAL_AGENT]: 'Local Agent (desktop app, no public API)',
  [SyncConnectorType.FILE_DROP]: 'File Drop (CSV/Excel export only)',
};

const CADENCE_LABELS: Record<string, string> = { 'real-time': 'Real-time', polling: 'Polling', batch: 'Batch / manual' };
const ENTITY_LABELS: Record<string, string> = {
  item: 'Items', stockLevel: 'Stock levels', customer: 'Customers', invoice: 'Invoices',
  payment: 'Payments', supplier: 'Suppliers', purchaseOrder: 'Purchase orders',
};

// FR-21.5: capabilities panel — shows what the selected connector type can
// actually move (entities/read-write/cadence) so the choice isn't blind.
const CapabilitiesPanel: React.FC<{ connectorType: SyncConnectorType }> = ({ connectorType }) => {
  const { data: catalog } = useQuery({ queryKey: ['connector-capabilities'], queryFn: integrationApi.getConnectorCapabilities });
  const entry = catalog?.find((c) => c.connectorType === connectorType);
  if (!entry) return null;

  if (!entry.implemented || !entry.capabilities) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-700">
        Registerable ahead of time, but this connector type isn't wired up to move data yet — the connection will sit in <span className="font-semibold">pending</span> until it is.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-slate-500 uppercase tracking-wider">Read / Write</span>
        <Badge tone={entry.capabilities.readWrite === 'read-write' ? 'emerald' : 'sky'}>{entry.capabilities.readWrite}</Badge>
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-slate-500 uppercase tracking-wider">Cadence</span>
        <Badge tone="slate">{CADENCE_LABELS[entry.capabilities.cadence] ?? entry.capabilities.cadence}</Badge>
      </div>
      <div>
        <span className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1">Supported Entities</span>
        <div className="flex flex-wrap gap-1.5">
          {entry.capabilities.supportedEntities.map((e) => <Badge key={e} tone="indigo">{ENTITY_LABELS[e] ?? e}</Badge>)}
        </div>
      </div>
    </div>
  );
};

// FR-21.12: after registering a Local Agent connection, show the generated
// pairing code so the Admin can type it into the downloadable agent during
// its own setup — the only handshake surface today ahead of the full
// agent/relay protocol (FR-21.3, Phase 3).
const PairingCodeStep: React.FC<{ connection: SyncConnection; onDone: () => void }> = ({ connection, onDone }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!connection.pairingCode) return;
    await navigator.clipboard.writeText(connection.pairingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500">
        Download the PharmaCore Local Agent on the machine running {connection.name}, then enter this pairing code when prompted to link it to this connection.
      </p>
      <div className="flex items-center justify-between gap-2 bg-slate-900 rounded-xl px-4 py-3.5">
        <span className="text-2xl font-mono font-bold tracking-[0.2em] text-white">{connection.pairingCode}</span>
        <button type="button" onClick={handleCopy} className="text-slate-300 hover:text-white shrink-0" title="Copy pairing code">
          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
      <p className="text-[10.5px] text-slate-400">This code won't be shown again in full — reissue a new one from the connection detail if it's lost.</p>
      <Button className="w-full" onClick={onDone}>Done</Button>
    </div>
  );
};

export const NewConnectionModal: React.FC<{ onClose: () => void; onCreated: () => void }> = ({ onClose, onCreated }) => {
  const [name, setName] = useState('');
  const [systemType, setSystemType] = useState<SyncSystemType>(SyncSystemType.MARG);
  const [connectorType, setConnectorType] = useState<SyncConnectorType>(SyncConnectorType.FILE_DROP);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<SyncConnection | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const connection = await integrationApi.createConnection({ name, systemType, connectorType });
      toast.success('Connection registered');
      if (connection.connectorType === SyncConnectorType.LOCAL_AGENT && connection.pairingCode) {
        setCreated(connection);
      } else {
        onCreated();
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not register this connection.'));
    } finally {
      setSaving(false);
    }
  };

  if (created) {
    return (
      <Modal title="Pair the Local Agent" onClose={onCreated}>
        <PairingCodeStep connection={created} onDone={onCreated} />
      </Modal>
    );
  }

  return (
    <Modal
      title="Connect an External System"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Register Connection</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Connection Name" required>
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Main store — Marg ERP" />
        </FormField>
        <FormField label="System">
          <Select value={systemType} onChange={(e) => setSystemType(e.target.value as SyncSystemType)}>
            {Object.values(SyncSystemType).map((s) => <option key={s} value={s}>{SYSTEM_LABELS[s]}</option>)}
          </Select>
        </FormField>
        <FormField label="Connector Type" hint="Only File Drop is wired up to actually sync data today — API-native and Local Agent connections can be registered ahead of time.">
          <Select value={connectorType} onChange={(e) => setConnectorType(e.target.value as SyncConnectorType)}>
            {Object.values(SyncConnectorType).map((c) => <option key={c} value={c}>{CONNECTOR_LABELS[c]}</option>)}
          </Select>
        </FormField>
        <CapabilitiesPanel connectorType={connectorType} />
      </form>
    </Modal>
  );
};

export default NewConnectionModal;
