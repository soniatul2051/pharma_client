import { apiClient, unwrap } from '@/shared/lib/apiClient';

export type StorageCategory =
  | 'branding'
  | 'medicines'
  | 'prescriptions'
  | 'invoices'
  | 'supplier-documents'
  | 'expenses'
  | 'visual-aids'
  | 'videos'
  | 'compliance'
  | 'recalls'
  | 'exports';

export interface StorageObjectRecord {
  _id: string;
  category: StorageCategory;
  provider: 'r2' | 'legacy_s3';
  key: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  checksumSha256?: string;
  status: 'reserved' | 'uploaded' | 'quarantined' | 'deleted';
  malwareScanStatus: 'pending' | 'clean' | 'flagged';
  createdAt: string;
}

export interface StorageUsageSummary {
  provider: 'r2' | 'legacy_s3';
  quotaBytes: number;
  usedBytes: number;
  reservedBytes: number;
  usagePct: number;
  warningThreshold: 0 | 70 | 85 | 95;
  classAOpsMonth: number;
  classBOpsMonth: number;
  opsMonthKey: string;
  byCategory: Array<{ _id: StorageCategory; count: number; bytes: number }>;
  recentFiles: StorageObjectRecord[];
}

export const getStorageUsage = (category?: StorageCategory) =>
  unwrap<StorageUsageSummary>(
    apiClient.get('/storage/usage', { params: category ? { category } : {} }),
  );

export const uploadStorageFile = (
  file: File,
  category: StorageCategory = 'compliance',
  branchId?: string,
) => {
  const form = new FormData();
  form.append('file', file);
  form.append('category', category);
  if (branchId) form.append('branchId', branchId);
  return unwrap<{ duplicate: boolean; storageObject: StorageObjectRecord }>(
    apiClient.post('/storage/upload', form),
  );
};

export const getStorageDownloadUrl = (id: string) =>
  unwrap<{ url: string; storageObject: StorageObjectRecord }>(
    apiClient.get(`/storage/${id}/download-url`),
  );

export const deleteStorageObject = (id: string) =>
  unwrap<null>(apiClient.delete(`/storage/${id}`));

export const cleanupOrphanedStorage = (olderThanHours = 24) =>
  unwrap<{ cleanedCount: number; freedBytes: number }>(
    apiClient.post('/storage/cleanup', {}, { params: { olderThanHours } }),
  );
