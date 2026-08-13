/**
 * Queued spreadsheet import, for any module whose API was built with
 * makeQueuedIoApi. Wraps ExcelMapper (file + column mapping) and then shows two
 * distinct progress phases, because they measure different things:
 *
 *  1. Upload — bytes leaving the browser. The only phase the client can measure,
 *     and on a slow link with a 25MB file it's most of the wait, so it gets its
 *     own bar rather than a bare spinner that reads as a hang.
 *  2. Import — the worker's own 0-100 as it writes in batches of 1,000, polled
 *     from the job until it reaches a terminal state.
 */
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, CheckCircle2, AlertTriangle, Loader2, XCircle, CloudUpload } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { ExcelMapper, type TargetField, type ImportPayload } from '@/shared/components/ExcelMapper';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { TERMINAL_JOB_STATES, type QueuedIoApi, type QueueJobState } from '@/shared/lib/queuedIo';

const POLL_INTERVAL_MS = 1000;

const STATE_LABELS: Record<QueueJobState, string> = {
  waiting: 'Queued — waiting for a worker',
  delayed: 'Queued — waiting for a worker',
  prioritized: 'Queued — waiting for a worker',
  paused: 'Paused',
  active: 'Importing',
  completed: 'Completed',
  failed: 'Failed',
  unknown: 'Working',
};

const formatDuration = (ms: number) => (ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`);

interface Props {
  api: QueuedIoApi;
  /** Modal title, e.g. "Bulk Import Suppliers". */
  title: string;
  /** Unique key for the polling query — one per module. */
  queryKey: string;
  targetFields: TargetField[];
  /** Explains how rows are matched and what "skipped" means for this entity. */
  matchingNote: string;
  skippedNote?: string;
  /** Extra scalars the importer needs alongside the file, e.g. branchId. */
  uploadParams?: Record<string, string | undefined>;
  /** Rendered above the mapper — e.g. a branch selector the import requires. */
  beforeMapper?: React.ReactNode;
  /** Blocks submission when a required `beforeMapper` choice is missing. */
  blockedReason?: string;
  onClose: () => void;
  onImported: () => void;
}

export const QueuedImportModal: React.FC<Props> = ({
  api,
  title,
  queryKey,
  targetFields,
  matchingNote,
  skippedNote,
  uploadParams,
  beforeMapper,
  blockedReason,
  onClose,
  onImported,
}) => {
  const [queueing, setQueueing] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [queuedCount, setQueuedCount] = useState(0);
  const [error, setError] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  // Guards against onImported() firing on every poll once the job completes.
  const [notified, setNotified] = useState(false);

  const { data: status, error: statusError } = useQuery({
    queryKey: [queryKey, jobId],
    queryFn: () => api.getUploadStatus(jobId!),
    enabled: !!jobId,
    refetchInterval: (query) =>
      query.state.data && TERMINAL_JOB_STATES.includes(query.state.data.state) ? false : POLL_INTERVAL_MS,
  });

  const state = status?.state;
  const isRunning = !!jobId && !!state && !TERMINAL_JOB_STATES.includes(state);
  const result = status?.state === 'completed' ? status.result : null;

  // Refresh the parent list once, as soon as the import lands. In an effect
  // rather than inline, since onImported() invalidates queries on the parent —
  // doing that during render updates another component mid-render.
  React.useEffect(() => {
    if (status?.state === 'completed' && !notified) {
      setNotified(true);
      onImported();
    }
  }, [status?.state, notified, onImported]);

  const handleImport = async ({ file, mapping }: ImportPayload) => {
    if (blockedReason) {
      setError(blockedReason);
      return;
    }
    setError('');
    setUploadPercent(0);
    setQueueing(true);
    try {
      // `mapping` is already keyed by sheet column — the exact shape the
      // server's ExcelMapper expects, so it goes over the wire untouched.
      const { jobId: id, queued } = await api.uploadFile(file, mapping, setUploadPercent, uploadParams);
      setQueuedCount(queued);
      setJobId(id);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not queue the import.'));
    } finally {
      setQueueing(false);
    }
  };

  const handleCancel = async () => {
    if (!jobId) return;
    setCancelling(true);
    try {
      await api.cancelUpload(jobId);
      toast.success('Import cancellation requested.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not cancel the import.'));
    } finally {
      setCancelling(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      await api.downloadTemplate('excel');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not download the template.'));
    }
  };

  const renderFooter = () => {
    if (isRunning) {
      return (
        <>
          <Button variant="secondary" size="sm" onClick={handleCancel} loading={cancelling}>Cancel Import</Button>
          <Button size="sm" onClick={onClose}>Run in Background</Button>
        </>
      );
    }
    if (jobId) return <Button size="sm" onClick={onClose}>Done</Button>;
    // While mapping, ExcelMapper renders its own Import button.
    return <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>;
  };

  const renderJobView = () => {
    if (statusError) {
      return (
        <div className="text-center py-4 space-y-3">
          <div className="inline-flex h-12 w-12 rounded-full bg-amber-50 text-amber-600 items-center justify-center border border-amber-200">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">Lost track of this import</p>
          <p className="text-xs text-slate-500">{apiErrorMessage(statusError, 'The job may have expired.')}</p>
          <p className="text-xs text-slate-500">It may still be running — refresh the list in a moment.</p>
        </div>
      );
    }

    if (status?.state === 'failed') {
      const cancelled = /cancel/i.test(status.failedReason ?? '');
      return (
        <div className="text-center py-4 space-y-3">
          <div className="inline-flex h-12 w-12 rounded-full bg-rose-50 text-rose-600 items-center justify-center border border-rose-200">
            <XCircle className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">{cancelled ? 'Import cancelled' : 'Import failed'}</p>
          <p className="text-xs text-slate-500">{status.failedReason || 'The worker reported an error.'}</p>
          {cancelled && (
            <p className="text-xs text-slate-500">Rows written before you cancelled were kept — re-uploading the same file is safe.</p>
          )}
        </div>
      );
    }

    if (result) {
      return (
        <div className="py-2 space-y-4">
          <div className="text-center space-y-2">
            <div className="inline-flex h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center border border-emerald-200">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              Imported {result.total.toLocaleString()} rows in {formatDuration(result.durationMs)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Created', value: result.created, tone: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
              { label: 'Updated', value: result.updated, tone: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
              { label: 'Skipped', value: result.skipped, tone: 'text-slate-500 bg-slate-50 border-slate-200' },
            ].map((s) => (
              <div key={s.label} className={`rounded-xl border px-3 py-2 text-center ${s.tone}`}>
                <p className="text-lg font-bold leading-tight">{s.value.toLocaleString()}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wide">{s.label}</p>
              </div>
            ))}
          </div>

          {result.skipped > 0 && skippedNote && (
            <p className="text-[11px] text-slate-500 text-center">{skippedNote}</p>
          )}

          {result.errors.length > 0 && (
            <div className="text-left bg-amber-50 border border-amber-200 rounded-lg p-3 max-h-40 overflow-y-auto space-y-1">
              {result.errors.map((e, i) => (
                <p key={i} className="text-[11px] text-amber-700 wrap-break-word">{e}</p>
              ))}
            </div>
          )}
        </div>
      );
    }

    const progress = status?.progress ?? 0;
    const active = status?.state === 'active';
    return (
      <div className="py-6 space-y-4">
        <div className="flex items-center gap-2.5 justify-center text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
          <span className="text-sm font-semibold">{STATE_LABELS[state ?? 'unknown'] ?? 'Working'}</span>
        </div>

        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full bg-indigo-500 transition-[width] duration-500 ease-out ${active ? '' : 'animate-pulse w-1/4'}`}
              style={active ? { width: `${Math.max(progress, 2)}%` } : undefined}
            />
          </div>
          <div className="flex justify-between text-[11px] font-semibold text-slate-400">
            <span>{queuedCount > 0 ? `${queuedCount.toLocaleString()} rows` : ''}</span>
            <span className="tabular-nums">{active ? `${progress}%` : '—'}</span>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 text-center">
          Writing in batches of 1,000. You can close this — the import keeps running.
        </p>
      </div>
    );
  };

  return (
    <Modal title={title} onClose={onClose} widthClass="max-w-2xl" footer={renderFooter()}>
      {jobId ? (
        renderJobView()
      ) : (
        <div className="space-y-3">
          {beforeMapper}

          <ExcelMapper
            targetFields={targetFields}
            onSubmit={handleImport}
            submitting={queueing}
            submitLabel={uploadPercent > 0 && uploadPercent < 100 ? `Uploading ${uploadPercent}%` : 'Upload & Import'}
            footerSlot={
              <button
                type="button"
                onClick={downloadTemplate}
                className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 mx-auto"
              >
                <Download className="h-3.5 w-3.5" /> Download template
              </button>
            }
          />

          {/* Phase 1 of 2 — see the file header. Replaced by the job's own
              progress once the server takes over. */}
          {queueing && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="flex items-center gap-1.5 text-indigo-700">
                  <CloudUpload className="h-3.5 w-3.5" />
                  {uploadPercent >= 100 ? 'Reading rows on the server…' : 'Uploading file'}
                </span>
                <span className="text-indigo-600 tabular-nums">{uploadPercent}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-indigo-100 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-indigo-500 transition-[width] duration-200 ease-out ${uploadPercent >= 100 ? 'animate-pulse' : ''}`}
                  style={{ width: `${Math.max(uploadPercent, 2)}%` }}
                />
              </div>
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            Only mapped columns are imported. {matchingNote} Numbers, dates and yes/no values are parsed by the server.
          </p>
          {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        </div>
      )}
    </Modal>
  );
};

export default QueuedImportModal;
