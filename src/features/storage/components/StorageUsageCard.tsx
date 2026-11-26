import React, { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HardDrive, Upload, Trash2, ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as storageApi from '../api/storage.api';

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}

export const StorageUsageCard: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [cleaning, setCleaning] = useState(false);

  const { data: usage, isLoading, refetch } = useQuery({
    queryKey: ['storage-usage'],
    queryFn: () => storageApi.getStorageUsage(),
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await storageApi.uploadStorageFile(file, 'compliance');
      toast.success(res.duplicate ? 'Duplicate detected — reused existing file.' : 'File uploaded to private storage.');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Upload failed.'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleOpen = async (id: string) => {
    try {
      const { url } = await storageApi.getStorageDownloadUrl(id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate download URL.'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await storageApi.deleteStorageObject(id);
      toast.success('File deleted');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not delete file.'));
    }
  };

  const handleCleanup = async () => {
    setCleaning(true);
    try {
      const res = await storageApi.cleanupOrphanedStorage(24);
      toast.success(`Cleaned ${res.cleanedCount} stale reservations (${formatBytes(res.freedBytes)} freed).`);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Cleanup failed.'));
    } finally {
      setCleaning(false);
    }
  };

  const pct = usage?.usagePct ?? 0;
  const barColor =
    pct >= 95 ? 'bg-rose-600' : pct >= 85 ? 'bg-amber-500' : pct >= 70 ? 'bg-yellow-500' : 'bg-indigo-600';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4.5 w-4.5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-800">Object Storage & Quota</h2>
            <p className="text-[11px] text-slate-400">
              Provider: <span className="font-semibold uppercase">{usage?.provider ?? '—'}</span> · Private signed URLs
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input ref={fileRef} type="file" className="hidden" onChange={handleUpload} />
          <Button size="sm" variant="secondary" icon={RefreshCw} loading={cleaning} onClick={handleCleanup}>
            Clean Orphans
          </Button>
          <Button size="sm" icon={Upload} loading={uploading} onClick={() => fileRef.current?.click()}>
            Upload File
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
      ) : usage ? (
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                {formatBytes(usage.usedBytes)} / {formatBytes(usage.quotaBytes)} ({pct.toFixed(1)}%)
              </span>
              <span className="text-slate-400">
                {usage.opsMonthKey}: {usage.classAOpsMonth} Class A · {usage.classBOpsMonth} Class B ops
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div className={`h-full transition-all ${barColor}`} style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
            {usage.warningThreshold >= 70 && (
              <div className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Storage usage has crossed the {usage.warningThreshold}% warning threshold.
              </div>
            )}
          </div>

          {usage.recentFiles.length > 0 && (
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Recent Files</div>
              <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                {usage.recentFiles.slice(0, 10).map((f) => (
                  <div key={f._id} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-700 truncate">{f.originalName}</div>
                      <div className="text-[11px] text-slate-400">
                        {f.category} · {formatBytes(f.sizeBytes)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge tone={f.status === 'quarantined' ? 'rose' : 'emerald'}>{f.status}</Badge>
                      <button
                        type="button"
                        onClick={() => handleOpen(f._id)}
                        title="Open signed URL"
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(f._id)}
                        title="Delete file"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
};

export default StorageUsageCard;
