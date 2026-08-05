import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type {
  SyncConnection, SyncConnectorType, SyncSystemType, SyncPolicy, SyncDirection, SyncOwner,
  ConnectionStatus, SyncLogEntry, SyncConflictEntry, FileImportSummary, CdmEntityType,
} from '@/shared/types';

export const listConnections = () => unwrap<SyncConnection[]>(apiClient.get('/integrations/connections'));

export const createConnection = (payload: { name: string; systemType: SyncSystemType; connectorType: SyncConnectorType }) =>
  unwrap<SyncConnection>(apiClient.post('/integrations/connections', payload));

export const setPolicy = (
  connectionId: string,
  payload: { entityType: CdmEntityType; direction: SyncDirection; ownerSystem: SyncOwner; autoResolve?: boolean },
) => unwrap<SyncPolicy>(apiClient.put(`/integrations/connections/${connectionId}/policy`, payload));

export const listPolicies = (connectionId: string) =>
  unwrap<SyncPolicy[]>(apiClient.get(`/integrations/connections/${connectionId}/policies`));

export const importFile = (connectionId: string, entityType: CdmEntityType, file: File, mapping: Record<string, string>) => {
  const form = new FormData();
  form.append('file', file);
  form.append('entityType', entityType);
  form.append('mapping', JSON.stringify(mapping));
  return unwrap<FileImportSummary>(apiClient.post(`/integrations/${connectionId}/import`, form));
};

export const getConnectionStatus = (connectionId: string) =>
  unwrap<ConnectionStatus>(apiClient.get(`/integrations/${connectionId}/status`));

export const getConnectionLogs = (connectionId: string) =>
  unwrap<SyncLogEntry[]>(apiClient.get(`/integrations/${connectionId}/logs`));

export const listConflicts = (status?: 'pending' | 'resolved') =>
  unwrap<SyncConflictEntry[]>(apiClient.get('/integrations/conflicts', { params: { status } }));

export const resolveConflict = (id: string, resolution: 'kept_external' | 'kept_internal') =>
  unwrap<SyncConflictEntry>(apiClient.post(`/integrations/conflicts/${id}/resolve`, { resolution }));
