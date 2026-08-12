import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, CheckCircle2, AlertTriangle, Loader2, XCircle } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { ExcelMapper, type TargetField, type ImportPayload } from '@/shared/components/ExcelMapper';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import * as customerApi from '../api/customer.api';
import type { BulkUploadState } from '../api/customer.api';

/**
 * Target fields for the customer importer. Keys are the canonical names
 * handleCustomerImport reads in the worker; `aliases` are pre-normalised
 * (lowercase, alphanumerics only) extra header spellings for auto-matching.
 */
const CUSTOMER_IMPORT_FIELDS: TargetField[] = [
  { key: 'name', label: 'Name', required: true, aliases: ['customername', 'fullname', 'party'] },
  { key: 'phone', label: 'Phone', required: true, aliases: ['mobile', 'customerphone', 'contact', 'contactno', 'phoneno', 'mobileno'] },

  { key: 'email', label: 'Email', aliases: ['emailaddress', 'emailid', 'mail'] },
  { key: 'altPhone', label: 'Alt Phone', aliases: ['alternatephone', 'alternatenumber', 'secondaryphone'] },
  { key: 'whatsappNumber', label: 'WhatsApp', aliases: ['whatsapp', 'whatsappno'] },

  { key: 'addressLine', label: 'Address', aliases: ['addressline', 'street', 'addressline1'] },
  { key: 'city', label: 'City', aliases: ['town'] },
  { key: 'state', label: 'State' },
  { key: 'stateCode', label: 'State Code', aliases: ['gststatecode'] },
  { key: 'pinCode', label: 'PIN Code', aliases: ['pincode', 'pin', 'zip', 'zipcode', 'postalcode'] },

  { key: 'gender', label: 'Gender', hint: 'male / female / other', aliases: ['sex'] },
  { key: 'dob', label: 'Date of Birth', aliases: ['dob', 'birthdate', 'birthday'] },
  { key: 'anniversaryDate', label: 'Anniversary', aliases: ['anniversary'] },
  { key: 'occupation', label: 'Occupation', aliases: ['profession'] },

  { key: 'outstandingDue', label: 'Outstanding Due', hint: 'opening balance', aliases: ['outstanding', 'due', 'balance', 'openingbalance'] },
  { key: 'creditLimit', label: 'Credit Limit', aliases: ['credit'] },
  { key: 'loyaltyPoints', label: 'Loyalty Points', aliases: ['loyalty', 'points'] },
  { key: 'isWholesale', label: 'Wholesale', hint: 'yes / no', aliases: ['iswholesale'] },
  { key: 'gstNumber', label: 'GST Number', aliases: ['gstin', 'gst', 'gstno'] },
  { key: 'panNumber', label: 'PAN Number', aliases: ['pan', 'panno'] },

  { key: 'source', label: 'Source', hint: 'walk_in / referral / online', aliases: ['leadsource'] },
  { key: 'notes', label: 'Notes', aliases: ['remarks', 'comment', 'comments'] },
];

const TERMINAL_STATES: BulkUploadState[] = ['completed', 'failed'];
const POLL_INTERVAL_MS = 1000;

const STATE_LABELS: Record<BulkUploadState, string> = {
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
  onClose: () => void;
  onImported: () => void;
}

export const CustomerBulkImportModal: React.FC<Props> = ({ onClose, onImported }) => {
  const [queueing, setQueueing] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [queuedCount, setQueuedCount] = useState(0);
  const [error, setError] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  // Guards against onImported() firing on every poll once the job completes.
  const [notified, setNotified] = useState(false);

  const { data: status, error: statusError } = useQuery({
    queryKey: ['customer-bulk-upload', jobId],
    queryFn: () => customerApi.getCustomerBulkUploadStatus(jobId!),
    enabled: !!jobId,
    // Stop polling the moment the job reaches a terminal state.
    refetchInterval: (query) =>
      query.state.data && TERMINAL_STATES.includes(query.state.data.state) ? false : POLL_INTERVAL_MS,
  });

  const state = status?.state;
  const isRunning = !!jobId && !!state && !TERMINAL_STATES.includes(state);
  const result = status?.state === 'completed' ? status.result : null;

  // Refresh the customer list once, as soon as the import lands. In an effect
  // rather than inline, since onImported() invalidates queries on the parent —
  // doing that during render updates another component mid-render.
  React.useEffect(() => {
    if (status?.state === 'completed' && !notified) {
      setNotified(true);
      onImported();
    }
  }, [status?.state, notified, onImported]);

  const handleImport = async ({ file, mapping }: ImportPayload) => {
    setError('');
    setUploadPercent(0);
    setQueueing(true);
    try {
      // `mapping` is already keyed by sheet column — the exact shape the
      // server's ExcelMapper expects, so it goes over the wire untouched.
      const { jobId: id, queued } = await customerApi.bulkUploadCustomersFile(file, mapping, setUploadPercent);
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
      await customerApi.cancelCustomerBulkUpload(jobId);
      toast.success('Import cancellation requested.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not cancel the import.'));
    } finally {
      setCancelling(false);
    }
  };

  const downloadTemplate = async () => {
    // Served by the API so the sample columns can't drift from what the
    // importer accepts; headers match the field labels, so a file saved from
    // this auto-maps end to end.
    try {
      await customerApi.downloadCustomerBulkTemplate('excel');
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
          <p className="text-xs text-slate-500">It may still be running — refresh the customer list in a moment.</p>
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
            <p className="text-xs text-slate-500">Rows written before you cancelled were kept — re-uploading the same file is safe, it updates rather than duplicates.</p>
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

          {result.skipped > 0 && (
            <p className="text-[11px] text-slate-500 text-center">
              Skipped rows were missing a name or phone, or repeated a phone number already in the file.
            </p>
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

    // Queued or actively writing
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
            <span>{active ? `${progress}%` : '—'}</span>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 text-center">
          Writing in batches of 1,000. You can close this — the import keeps running.
        </p>
      </div>
    );
  };

  return (
    <Modal title="Bulk Import Customers" onClose={onClose} widthClass="max-w-2xl" footer={renderFooter()}>
      {jobId ? (
        renderJobView()
      ) : (
        <div className="space-y-3">
          <ExcelMapper
            targetFields={CUSTOMER_IMPORT_FIELDS}
            onSubmit={handleImport}
            submitting={queueing}
            submitLabel={
              queueing && uploadPercent > 0 && uploadPercent < 100 ? `Uploading ${uploadPercent}%` : 'Upload & Import'
            }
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
          <p className="text-[11px] text-slate-400">
            Only mapped columns are imported. Existing customers are matched on phone and updated, not duplicated.
            Dates, numbers and yes/no values are parsed by the server.
          </p>
          {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        </div>
      )}
    </Modal>
  );
};

export default CustomerBulkImportModal;
