import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { FeatureDefinition, FeatureKey, PresetKey, WorkspacePreset } from '@/shared/features/featureRegistry';

export interface FeatureAuditEntry {
  version: number;
  action: 'update' | 'apply_preset' | 'reset';
  preset?: string;
  enabledFeatures: string[];
  disabledFeatures: string[];
  changedBy?: string;
  changedByName?: string;
  changedAt: string;
}

export interface FeatureSettingsResponse {
  businessId: string;
  planState: 'active' | 'trial' | 'expired';
  preset: PresetKey | string;
  version: number;
  enabledFeatures: FeatureKey[];
  disabledFeatures: FeatureKey[];
  lockedFeatures: FeatureKey[];
  updatedAt?: string;
  updatedBy?: string;
  auditHistory: FeatureAuditEntry[];
  registry?: FeatureDefinition[];
  presets?: WorkspacePreset[];
}

export const getFeatureSettings = () =>
  unwrap<FeatureSettingsResponse>(apiClient.get('/settings/features'));

export const patchFeatureSettings = (payload: {
  enabledFeatures?: FeatureKey[];
  disabledFeatures?: FeatureKey[];
  expectedVersion?: number;
  autoResolveDependencies?: boolean;
}) => unwrap<FeatureSettingsResponse>(apiClient.patch('/settings/features', payload));

export const listFeaturePresets = () =>
  unwrap<WorkspacePreset[]>(apiClient.get('/settings/features/presets'));

export const applyFeaturePreset = (payload: { preset: PresetKey; expectedVersion?: number }) =>
  unwrap<FeatureSettingsResponse>(apiClient.post('/settings/features/apply-preset', payload));

export const resetFeatureSettings = (payload?: { expectedVersion?: number }) =>
  unwrap<FeatureSettingsResponse>(apiClient.post('/settings/features/reset', payload ?? {}));
