/**
 * Queued export, for any module whose API was built with makeQueuedIoApi.
 *
 * The server builds the file on the DATA_EXPORT queue rather than streaming it
 * out of the request, so the flow is three steps: queue → poll for progress →
 * fetch the finished file. Crucially it exports the whole matching set, not the
 * page the browser has loaded, which is what a client-side XLSX dump is limited
 * to.
 */
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, CheckCircle2, AlertTriangle, Loader2, XCircle, FileSpreadsheet } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Select, FieldLabel } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import {
  TERMINAL_JOB_STATES,
  type QueuedIoApi,
  type QueueJobState,
  type ExportFormat,
  type ExportParams,
} from '@/shared/lib/queuedIo';

const POLL_INTERVAL_MS = 1000;

const STATE_LABELS: Record<QueueJobState, string> = {
  waiting: 'Queued — waiting for a worker',
  delayed: 'Queued — waiting for a worker',
  prioritized: 'Queued — waiting for a worker',
  paused: 'Paused',
  active: 'Building your file',
  completed: 'Ready',
  failed: 'Failed',
  unknown: 'Working',
};

const formatDuration = (ms: number) => (ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`);
const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};

interface Props {
  api: QueuedIoApi;
  /** Modal title, e.g. "Export Suppliers". */
  title: string;
  /** Plural noun used in the result line, e.g. "suppliers". */
  entityNoun: string;
  /** Unique key for the polling query — one per module. */
  queryKey: string;
  /** Filters to apply, beyond format/isActive which this modal owns. */
  params?: ExportParams;
  /** Human-readable lines describing `params`, shown before the export starts. */
  filterNotes?: string[];
  /** Hides the active/inactive selector for entities where it doesn't apply. */
  hideScope?: boolean;
  onClose: () => void;
}

export const QueuedExportModal: React.FC<Props> = ({
  api,
  title,
  entityNoun,
  queryKey,
  params,
  filterNotes,
  hideScope = false,
  onClose,
}) => {
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [scope, setScope] = useState<'active' | 'all'>('active');
  const [queueing, setQueueing] = useState(false);
  const [error, setError] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { data: status, error: statusError } = useQuery({
    queryKey: [queryKey, jobId],
    queryFn: () => api.getExportStatus(jobId!),
    enabled: !!jobId,
    // Stop polling the moment the job reaches a terminal state.
    refetchInterval: (query) =>
      query.state.data && TERMINAL_JOB_STATES.includes(query.state.data.state) ? false : POLL_INTERVAL_MS,
  });

  const state = status?.state;
  const isRunning = !!jobId && !!state && !TERMINAL_JOB_STATES.includes(state);
  const result = status?.state === 'completed' ? status.result : null;

  const handleExport = async () => {
    setError('');
    setQueueing(true);
    try {
      const { jobId: id } = await api.requestExport({
        format,
        ...(scope === 'all' ? { isActive: 'all' } : {}),
        ...params,
      });
      setJobId(id);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not queue the export.'));
    } finally {
      setQueueing(false);
    }
  };

  const handleDownload = async () => {
    if (!jobId || !result) return;
    setDownloading(true);
    try {
      await api.downloadExport(jobId, result.downloadName);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not download the file — it may have expired.'));
    } finally {
      setDownloading(false);
    }
  };

  const handleCancel = async () => {
    if (!jobId) return;
    setCancelling(true);
    try {
      await api.cancelExport(jobId);
      toast.success('Export cancellation requested.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not cancel the export.'));
    } finally {
      setCancelling(false);
    }
  };

  const renderFooter = () => {
    if (isRunning) {
      return (
        <>
          <Button variant="secondary" size="sm" onClick={handleCancel} loading={cancelling}>Cancel Export</Button>
          <Button size="sm" onClick={onClose}>Run in Background</Button>
        </>
      );
    }
    if (result) {
      return (
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          <Button size="sm" icon={Download} onClick={handleDownload} loading={downloading}>Download</Button>
        </>
      );
    }
    if (jobId) return <Button size="sm" onClick={onClose}>Close</Button>;
    return (
      <>
        <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
        <Button size="sm" icon={FileSpreadsheet} onClick={handleExport} loading={queueing}>Start Export</Button>
      </>
    );
  };

  const closeOnly = <Button size="sm" onClick={onClose}>Close</Button>;

  if (statusError) {
    return (
      <Modal title={title} onClose={onClose} widthClass="max-w-lg" footer={closeOnly}>
        <div className="text-center py-4 space-y-3">
          <div className="inline-flex h-12 w-12 rounded-full bg-amber-50 text-amber-600 items-center justify-center border border-amber-200">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">Lost track of this export</p>
          <p className="text-xs text-slate-500">{apiErrorMessage(statusError, 'The job may have expired.')}</p>
        </div>
      </Modal>
    );
  }

  if (status?.state === 'failed') {
    const cancelled = /cancel/i.test(status.failedReason ?? '');
    return (
      <Modal title={title} onClose={onClose} widthClass="max-w-lg" footer={closeOnly}>
        <div className="text-center py-4 space-y-3">
          <div className="inline-flex h-12 w-12 rounded-full bg-rose-50 text-rose-600 items-center justify-center border border-rose-200">
            <XCircle className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">{cancelled ? 'Export cancelled' : 'Export failed'}</p>
          <p className="text-xs text-slate-500">{status.failedReason || 'The worker reported an error.'}</p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={title} onClose={onClose} widthClass="max-w-lg" footer={renderFooter()}>
      {result ? (
        <div className="py-2 space-y-4">
          <div className="text-center space-y-2">
            <div className="inline-flex h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center border border-emerald-200">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              {result.rows.toLocaleString()} {entityNoun} exported in {formatDuration(result.durationMs)}
            </p>
            <p className="text-xs text-slate-500">{result.downloadName} · {formatBytes(result.sizeBytes)}</p>
          </div>
          <p className="text-[11px] text-slate-400 text-center">
            The file is kept on the server until{' '}
            {new Date(result.expiresAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}.
            Column headers match the import template, so you can edit this file and upload it straight back.
          </p>
        </div>
      ) : jobId ? (
        <div className="py-6 space-y-4">
          <div className="flex items-center gap-2.5 justify-center text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
            <span className="text-sm font-semibold">{STATE_LABELS[state ?? 'unknown'] ?? 'Working'}</span>
          </div>

          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full bg-indigo-500 transition-[width] duration-500 ease-out ${status?.state === 'active' ? '' : 'animate-pulse w-1/4'}`}
                style={status?.state === 'active' ? { width: `${Math.max(status?.progress ?? 0, 2)}%` } : undefined}
              />
            </div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-400">
              <span>{format.toUpperCase()}</span>
              <span className="tabular-nums">{status?.state === 'active' ? `${status?.progress ?? 0}%` : '—'}</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 text-center">
            Reading in pages of 500. You can close this — the export keeps running, and the file waits for you.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className={`grid gap-3 ${hideScope ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div className="space-y-1.5">
              <FieldLabel>Format</FieldLabel>
              <Select value={format} onChange={(e) => setFormat(e.target.value as ExportFormat)}>
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="csv">CSV (.csv)</option>
              </Select>
            </div>
            {!hideScope && (
              <div className="space-y-1.5">
                <FieldLabel>Include</FieldLabel>
                <Select value={scope} onChange={(e) => setScope(e.target.value as 'active' | 'all')}>
                  <option value="active">Active only</option>
                  <option value="all">Active + inactive</option>
                </Select>
              </div>
            )}
          </div>

          {!!filterNotes?.length && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 space-y-0.5">
              {filterNotes.map((note, i) => (
                <p key={i} className="text-[11px] font-semibold text-indigo-700">{note}</p>
              ))}
              <p className="text-[11px] text-indigo-500">Every matching record is exported, not just this page.</p>
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            The file is built in the background over your whole list, so it won't time out. Headers match the
            import template — edit the export and upload it back to bulk-update.
          </p>
          {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        </div>
      )}
    </Modal>
  );
};

export default QueuedExportModal;
