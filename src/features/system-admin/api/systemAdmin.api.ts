import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { SystemConfig } from '@/shared/types';

export interface BackupEntry {
  fileName: string;
  createdAt: string;
  sizeBytes: number;
}

export const triggerBackup = () => unwrap<BackupEntry>(apiClient.post('/admin/backups/run', {}));

export const getBackups = () => unwrap<{ backups: BackupEntry[]; prunedCount: number }>(apiClient.get('/admin/backups'));

export const exportBusinessData = () => apiClient.get('/admin/export', { responseType: 'blob' });

export const importMedicines = (file: File) => {
  const form = new FormData();
  form.append('file', file);
  return unwrap<{ imported: number; failed: number }>(apiClient.post('/admin/import/medicines', form));
};

export const getSystemConfig = () => unwrap<SystemConfig>(apiClient.get('/admin/config'));

export const updateSystemConfig = (payload: Partial<Omit<SystemConfig, 'businessId' | 'updatedAt'>>) =>
  unwrap<SystemConfig>(apiClient.patch('/admin/config', payload));
