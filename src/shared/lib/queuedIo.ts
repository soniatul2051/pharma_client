/**
 * Client for the queued bulk-import / export endpoints.
 *
 * Every module that supports them exposes the same eight calls under its own
 * base path, differing only in the path and the download filenames — so a
 * module builds its client with one `makeQueuedIoApi('/suppliers', 'supplier')`
 * call rather than restating the multipart handling, the blob download and the
 * job-polling types.
 *
 * Mirrors modules/common/queuedIo.controller.ts on the server.
 */
import { apiClient, unwrap } from './apiClient';

/* ── Job types ────────────────────────────────────────────────────────────── */

/** Terminal states end polling; the rest mean the job is still in flight. */
export type QueueJobState =
  | 'waiting'
  | 'active'
  | 'delayed'
  | 'prioritized'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'unknown';

export const TERMINAL_JOB_STATES: QueueJobState[] = ['completed', 'failed'];

export interface BulkUploadQueued {
  jobId: string;
  queued: number;
}

export interface BulkUploadResult {
  event: string;
  total: number;
  created: number;
  updated: number;
  skipped: number;
  batches: number;
  durationMs: number;
  /** Row-level write errors from MongoDB, capped server-side at 20. */
  errors: string[];
}

export interface BulkUploadStatus {
  id: string;
  event: string;
  state: QueueJobState;
  /** 0-100, only meaningful once the job is active. */
  progress: number;
  result: BulkUploadResult | null;
  failedReason?: string;
  processedOn?: number;
  finishedOn?: number;
}

export type ExportFormat = 'csv' | 'xlsx';

export interface ExportQueued {
  jobId: string;
  format: ExportFormat;
  /** Human-readable echo of the filters the server applied. */
  filters: string;
}

export interface ExportResult {
  event: string;
  format: ExportFormat;
  /** Opaque name in the server's export store — the download endpoint resolves it. */
  fileName: string;
  /** Name the file should be saved as. */
  downloadName: string;
  rows: number;
  sizeBytes: number;
  durationMs: number;
  expiresAt: string;
}

export interface ExportStatus {
  id: string;
  event: string;
  state: QueueJobState;
  progress: number;
  result: ExportResult | null;
  failedReason?: string;
  processedOn?: number;
  finishedOn?: number;
}

/** Query params an export accepts. Each module documents its own keys. */
export type ExportParams = Record<string, string | number | boolean | undefined>;

/* ── Helpers ──────────────────────────────────────────────────────────────── */

/** Triggers a browser download for a blob response. */
export const saveBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

/* ── Factory ──────────────────────────────────────────────────────────────── */

export interface QueuedIoApi {
  uploadFile: (
    file: File,
    mapping: Record<string, string>,
    onUploadProgress?: (percent: number) => void,
    params?: Record<string, string | undefined>,
  ) => Promise<BulkUploadQueued>;
  downloadTemplate: (format?: 'excel' | 'csv') => Promise<void>;
  getUploadStatus: (jobId: string) => Promise<BulkUploadStatus>;
  cancelUpload: (jobId: string) => Promise<{ jobId: string }>;
  requestExport: (params?: ExportParams) => Promise<ExportQueued>;
  getExportStatus: (jobId: string) => Promise<ExportStatus>;
  downloadExport: (jobId: string, downloadName: string) => Promise<void>;
  cancelExport: (jobId: string) => Promise<{ jobId: string }>;
}

/**
 * @param basePath   e.g. '/suppliers' or '/medicines/batches'
 * @param templateName filename stem for the downloaded import template
 */
export const makeQueuedIoApi = (basePath: string, templateName: string): QueuedIoApi => ({
  /**
   * Uploads the raw spreadsheet plus a column mapping keyed by the sheet's own
   * headers — `{ "Party Name": "name" }`. That direction matches the server's
   * ExcelMapper, which iterates the mapping as [excelColumn, targetField], so
   * the mapping goes over the wire untouched.
   *
   * The server extracts the rows, deletes the temp file and queues the mapped
   * data, so a 50k-row import travels as one file rather than a JSON body of
   * the same size. Upload can take a while on a slow link, so this overrides
   * the client's default 15s timeout.
   */
  uploadFile: (file, mapping, onUploadProgress, params) => {
    const form = new FormData();
    form.append('file', file);
    form.append('mapping', JSON.stringify(mapping));
    // Extra scalars the importer needs — e.g. the batch importer's branchId.
    for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined) form.append(k, v);

    return unwrap<BulkUploadQueued>(
      apiClient.post(`${basePath}/bulk`, form, {
        timeout: 120_000,
        onUploadProgress: (e) => {
          if (onUploadProgress && e.total) onUploadProgress(Math.round((e.loaded / e.total) * 100));
        },
      }),
    );
  },

  /** Server-owned template, so its columns can't drift from what the importer accepts. */
  downloadTemplate: async (format = 'excel') => {
    const res = await apiClient.get(`${basePath}/bulk/template`, {
      params: { format },
      responseType: 'blob',
    });
    saveBlob(res.data as Blob, `${templateName}-import-template.${format === 'csv' ? 'csv' : 'xlsx'}`);
  },

  getUploadStatus: (jobId) =>
    unwrap<BulkUploadStatus>(apiClient.get(`${basePath}/uploads/status/${jobId}`)),

  cancelUpload: (jobId) =>
    unwrap<{ jobId: string }>(apiClient.delete(`${basePath}/uploads/status/${jobId}`)),

  /**
   * Queues an export and returns a job id immediately — the file is built by a
   * worker over the whole matching set, not just the page the browser happens
   * to have loaded.
   */
  requestExport: (params = {}) =>
    // Filters travel as query params, not a body — the server whitelists them
    // there, so the POST body is deliberately an empty object.
    unwrap<ExportQueued>(apiClient.post(`${basePath}/exports`, {}, { params })),

  getExportStatus: (jobId) => unwrap<ExportStatus>(apiClient.get(`${basePath}/exports/${jobId}`)),

  /**
   * Fetches the generated file. Authorised by the job record server-side, so
   * the job id is all the client needs to hold on to.
   */
  downloadExport: async (jobId, downloadName) => {
    const res = await apiClient.get(`${basePath}/exports/${jobId}/download`, {
      responseType: 'blob',
      timeout: 120_000,
    });
    saveBlob(res.data as Blob, downloadName);
  },

  cancelExport: (jobId) => unwrap<{ jobId: string }>(apiClient.delete(`${basePath}/exports/${jobId}`)),
});
