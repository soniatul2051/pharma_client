/**
 * Reusable spreadsheet upload + column-mapping step.
 *
 * Column-oriented by design: one row per header found in the sheet, each with a
 * dropdown choosing the target field. That mirrors the wire format the API
 * expects — `{ "Customer Name": "name" }`, keyed by sheet column — so the state
 * here IS the payload, with no inversion step to get wrong.
 *
 * The component never uploads anything itself. It hands the caller the original
 * File plus the mapping; the server extracts the rows, applies the mapping and
 * queues the import, so nothing here needs to parse the whole file.
 *
 * Usage:
 *   <ExcelMapper
 *     targetFields={CUSTOMER_IMPORT_FIELDS}
 *     onSubmit={({ file, mapping }) => upload(file, mapping)}
 *     submitting={busy}
 *   />
 */
import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet, CloudUpload, X, Check, AlertTriangle,
  ChevronDown, ChevronUp, ArrowRight,
} from 'lucide-react';
import { Select } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';

/* ── Public types ─────────────────────────────────────────────────────────── */

export interface TargetField {
  key: string;
  label: string;
  required?: boolean;
  /** Shown under the label — e.g. accepted values. */
  hint?: string;
  /**
   * Extra header spellings to auto-match, already normalised (lowercase,
   * alphanumerics only). `label` and `key` are always tried first.
   */
  aliases?: string[];
}

export interface ImportPayload {
  file: File;
  /** Sheet column header → target field key. */
  mapping: Record<string, string>;
}

interface Props {
  targetFields: TargetField[];
  onSubmit: (payload: ImportPayload) => void;
  accept?: string;
  onFileChange?: (file: File | null) => void;
  /** Disables submit and shows a spinner while the caller uploads. */
  submitting?: boolean;
  submitLabel?: string;
  /** Rendered under the drop zone — e.g. a "download template" link. */
  footerSlot?: React.ReactNode;
}

/* ── Helpers ──────────────────────────────────────────────────────────────── */

const normalize = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, '');

const ACCEPTED_EXTENSIONS = /\.(xlsx|xls|csv)$/i;

/** Header + 5 preview rows is all the UI needs; the server reads the rest. */
const PREVIEW_ROWS = 5;

/**
 * Auto-matches headers to fields on label, key, then aliases. Each field is
 * claimed at most once, so a sheet with both "Phone" and "Alt Phone" doesn't
 * point them both at the same target.
 */
const getInitialMapping = (headers: string[], targetFields: TargetField[]) => {
  const result: Record<string, string> = {};
  const claimed = new Set<string>();

  for (const header of headers) {
    const normalized = normalize(header);
    const match = targetFields.find(
      (f) =>
        !claimed.has(f.key) &&
        (normalize(f.label) === normalized ||
          normalize(f.key) === normalized ||
          f.aliases?.includes(normalized)),
    );
    if (match) {
      result[header] = match.key;
      claimed.add(match.key);
    }
  }
  return result;
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};

type MappingStatus = 'required' | 'optional' | 'ignored';

const DOT_CLASSES: Record<MappingStatus, string> = {
  required: 'bg-emerald-500',
  optional: 'bg-indigo-500',
  ignored: 'bg-slate-300',
};

/* ── Component ────────────────────────────────────────────────────────────── */

export const ExcelMapper: React.FC<Props> = ({
  targetFields,
  onSubmit,
  accept = '.xlsx,.xls,.csv',
  onFileChange,
  submitting = false,
  submitLabel = 'Import Data',
  footerSlot,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);

  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [isDragging, setIsDragging] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState('');

  // A file dropped outside the zone makes the browser navigate to it, throwing
  // away the app. Swallow file drops at the window level while mounted.
  React.useEffect(() => {
    const swallow = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
    };
    window.addEventListener('dragover', swallow);
    window.addEventListener('drop', swallow);
    return () => {
      window.removeEventListener('dragover', swallow);
      window.removeEventListener('drop', swallow);
    };
  }, []);

  const parseFile = async (uploaded: File) => {
    // `accept` only filters the picker dialog — a dropped file bypasses it.
    if (!ACCEPTED_EXTENSIONS.test(uploaded.name)) {
      setError('Unsupported file type. Use a .xlsx, .xls or .csv file.');
      return;
    }
    setError('');
    setParsing(true);
    try {
      const buf = await uploaded.arrayBuffer();
      // Only the header and a few preview rows are read — the server parses the
      // rest. Object mode (not `header: 1`) matches how the server reads the
      // sheet, including how it renames duplicate headers to "Name", "Name_1";
      // reading raw header strings here would offer columns that don't exist
      // server-side and the mapping would silently miss.
      const wb = XLSX.read(buf, { type: 'array', sheetRows: PREVIEW_ROWS + 1 });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

      if (!data.length) {
        setError('No data rows found under the header in this file.');
        return;
      }

      const extractedHeaders = Object.keys(data[0]);
      setHeaders(extractedHeaders);
      setRows(data);
      setMapping(getInitialMapping(extractedHeaders, targetFields));
      setFile(uploaded);
      onFileChange?.(uploaded);
    } catch {
      setError('Could not read this file. Use a .xlsx, .xls, or .csv export.');
    } finally {
      setParsing(false);
    }
  };

  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) await parseFile(f);
    // Reset so re-picking the same file after an error still fires onChange.
    e.target.value = '';
  };

  // dragenter/dragleave also fire crossing child elements, which makes a naive
  // boolean flicker. Counting enters against leaves keeps the state stable.
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current += 1;
    if (e.dataTransfer.types?.includes('Files')) setIsDragging(true);
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // without this the browser refuses the drop entirely
    e.dataTransfer.dropEffect = 'copy';
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current -= 1;
    if (dragDepth.current <= 0) {
      dragDepth.current = 0;
      setIsDragging(false);
    }
  };
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current = 0;
    setIsDragging(false);
    if (parsing) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) await parseFile(dropped);
  };

  const handleRemoveFile = () => {
    setFile(null);
    setHeaders([]);
    setRows([]);
    setMapping({});
    setError('');
    onFileChange?.(null);
  };

  /* ── Derived ── */
  const missingRequired = targetFields
    .filter((f) => f.required)
    .filter((f) => !Object.values(mapping).includes(f.key));

  const mappedCount = Object.values(mapping).filter(Boolean).length;
  const ignoredCount = headers.length - mappedCount;
  const canSubmit = !!file && missingRequired.length === 0 && !submitting;

  const handleSubmit = () => {
    if (!canSubmit || !file) return;
    // Drop ignored columns so the payload carries only real assignments.
    const cleaned = Object.fromEntries(Object.entries(mapping).filter(([, key]) => key));
    onSubmit({ file, mapping: cleaned });
  };

  const getSampleValues = (header: string) =>
    rows.map((r) => String(r[header] ?? '').trim()).filter(Boolean).slice(0, 3).join(', ');

  const getMappingStatus = (header: string): MappingStatus => {
    const key = mapping[header];
    if (!key) return 'ignored';
    return targetFields.find((f) => f.key === key)?.required ? 'required' : 'optional';
  };

  /* ─────────────────────────────────────────────────────────────────────── */
  return (
    <div className="flex flex-col gap-4">
      {/* ── Step 1: file ── */}
      {!file ? (
        <>
          <label
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center gap-2 py-9 px-6 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
              isDragging
                ? 'border-indigo-400 bg-indigo-50/60 text-indigo-600'
                : 'border-slate-200 hover:border-indigo-300 text-slate-400 hover:text-indigo-500'
            }`}
          >
            <div className={`h-14 w-14 rounded-xl flex items-center justify-center transition-transform ${isDragging ? 'bg-indigo-100 text-indigo-600 scale-105' : 'bg-slate-50 text-slate-400'}`}>
              <CloudUpload className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-700">
              {parsing ? 'Reading file…' : isDragging ? 'Drop your file here' : 'Drop your file or click to browse'}
            </p>
            <p className="text-[11px] text-slate-400">Supports {accept.split(',').join(', ')}</p>
            <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleInputChange} disabled={parsing} />
          </label>
          {footerSlot}
        </>
      ) : (
        /* ── File info card ── */
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="h-11 w-11 rounded-lg shrink-0 bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-800 truncate">{file.name}</p>
            <p className="text-[11px] text-slate-400">
              {formatBytes(file.size)} · {headers.length} columns · full row count read on the server
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>Change</Button>
          <button
            onClick={handleRemoveFile}
            title="Remove file"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
          <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleInputChange} />
        </div>
      )}

      {error && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {error}
        </div>
      )}

      {/* ── Step 2: mapping ── */}
      {headers.length > 0 && (
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-xs font-bold text-slate-800">Map Columns</p>
              <p className="text-[11px] text-slate-400">
                {mappedCount} mapped · {ignoredCount} ignored · {headers.length} total
              </p>
            </div>
            <div className="flex gap-3 items-center text-[10px] text-slate-400">
              {(['required', 'optional', 'ignored'] as MappingStatus[]).map((s) => (
                <span key={s} className="flex items-center gap-1 capitalize">
                  <span className={`h-2 w-2 rounded-full ${DOT_CLASSES[s]}`} />
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {headers.map((header, i) => {
              const status = getMappingStatus(header);
              const samples = getSampleValues(header);
              return (
                <div
                  key={header}
                  className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-2.5 ${
                    i === headers.length - 1 ? '' : 'border-b border-slate-100'
                  } ${i % 2 ? 'bg-slate-50/60' : ''}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${DOT_CLASSES[status]}`} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-700 truncate">{header}</p>
                      {samples && <p className="text-[10px] text-slate-400 truncate">{samples}</p>}
                    </div>
                  </div>

                  <ArrowRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />

                  <Select
                    value={mapping[header] || ''}
                    onChange={(e) => setMapping((prev) => ({ ...prev, [header]: e.target.value }))}
                    className={
                      status === 'required' ? 'border-emerald-300' : status === 'optional' ? 'border-indigo-300' : ''
                    }
                  >
                    <option value="">— Ignore column —</option>
                    {targetFields.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.label}{f.required ? ' *' : ''}{f.hint ? ` (${f.hint})` : ''}
                      </option>
                    ))}
                  </Select>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Step 3: preview ── */}
      {rows.length > 0 && (
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowPreview((s) => !s)}
            className="w-full px-4 py-2.5 bg-slate-50 flex items-center justify-between hover:bg-slate-100 transition-colors"
          >
            <span className="text-xs font-bold text-slate-800">
              Data Preview <span className="font-normal text-slate-400">(first {rows.length} rows)</span>
            </span>
            {showPreview ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </button>

          {showPreview && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr>
                    {headers.map((h) => (
                      <th key={h} className="px-3 py-2 text-left font-semibold text-slate-500 bg-slate-50 border-b border-slate-200 whitespace-nowrap">
                        {h}
                        {mapping[h] && (
                          <span className="ml-1.5 text-[10px] font-medium text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                            → {targetFields.find((f) => f.key === mapping[h])?.label ?? mapping[h]}
                          </span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, ri) => (
                    <tr key={ri} className={ri % 2 ? 'bg-slate-50/60' : ''}>
                      {headers.map((h) => (
                        <td key={`${ri}-${h}`} className="px-3 py-2 text-slate-600 border-b border-slate-100 max-w-50 truncate whitespace-nowrap">
                          {String(row[h] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Readiness ── */}
      {headers.length > 0 && (
        missingRequired.length > 0 ? (
          <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-800">Required fields not mapped</p>
              <p className="text-[11px] text-amber-700">{missingRequired.map((f) => f.label).join(', ')}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
            <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            <p className="text-[11px] text-emerald-700 font-medium">
              All required fields are mapped. Ready to import.
              {ignoredCount > 0 && ` ${ignoredCount} column${ignoredCount > 1 ? 's' : ''} will be ignored.`}
            </p>
          </div>
        )
      )}

      {/* ── Submit ── */}
      {headers.length > 0 && (
        <div className="flex justify-end">
          <Button size="sm" onClick={handleSubmit} disabled={!canSubmit} loading={submitting}>
            {submitLabel}
          </Button>
        </div>
      )}
    </div>
  );
};

export default ExcelMapper;
