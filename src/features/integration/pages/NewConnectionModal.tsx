import React, { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { SyncSystemType, SyncConnectorType } from '@/shared/types';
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

export const NewConnectionModal: React.FC<{ onClose: () => void; onCreated: () => void }> = ({ onClose, onCreated }) => {
  const [name, setName] = useState('');
  const [systemType, setSystemType] = useState<SyncSystemType>(SyncSystemType.MARG);
  const [connectorType, setConnectorType] = useState<SyncConnectorType>(SyncConnectorType.FILE_DROP);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await integrationApi.createConnection({ name, systemType, connectorType });
      toast.success('Connection registered');
      onCreated();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not register this connection.'));
    } finally {
      setSaving(false);
    }
  };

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
      </form>
    </Modal>
  );
};

export default NewConnectionModal;
