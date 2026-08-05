import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Upload, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import type { FileImportSummary } from '@/shared/types';
import * as integrationApi from '../api/integration.api';

const ENTITY_FIELDS: Record<'item' | 'customer', { key: string; label: string; required?: boolean }[]> = {
  item: [
    { key: 'name', label: 'Item Name', required: true },
    { key: 'externalId', label: 'External ID (if the export has one)' },
    { key: 'genericName', label: 'Generic Name' },
    { key: 'manufacturer', label: 'Manufacturer' },
    { key: 'category', label: 'Category' },
    { key: 'unit', label: 'Unit' },
    { key: 'hsnCode', label: 'HSN Code' },
    { key: 'gstPercent', label: 'GST %' },
    { key: 'barcode', label: 'Barcode' },
    { key: 'mrp', label: 'MRP' },
  ],
  customer: [
    { key: 'name', label: 'Customer Name', required: true },
    { key: 'phone', label: 'Phone', required: true },
    { key: 'externalId', label: 'External ID (if the export has one)' },
    { key: 'email', label: 'Email' },
    { key: 'address', label: 'Address' },
    { key: 'gstNumber', label: 'GSTIN' },
    { key: 'openingBalance', label: 'Opening Balance' },
  ],
};

const guessColumn = (columns: string[], field: string) => {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
  return columns.find((c) => norm(c) === norm(field)) ?? '';
};

interface Props {
  connectionId: string;
  onClose: () => void;
  onImported: () => void;
}

export const ImportFileModal: React.FC<Props> = ({ connectionId, onClose, onImported }) => {
  const [entityType, setEntityType] = useState<'item' | 'customer'>('item');
  const [file, setFile] = useState<File | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<FileImportSummary | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError('');
    setResult(null);
    setParsing(true);
    try {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
      if (rows.length === 0) { setError('No rows found in this file.'); setParsing(false); return; }
      const cols = Object.keys(rows[0]);
      setColumns(cols);
      setMapping(Object.fromEntries(ENTITY_FIELDS[entityType].map((f2) => [f2.key, guessColumn(cols, f2.key)])));
      setFile(f);
    } catch {
      setError('Could not read this file. Use a .xlsx, .xls, or .csv export.');
    } finally {
      setParsing(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    const requiredFields = ENTITY_FIELDS[entityType].filter((f) => f.required);
    if (requiredFields.some((f) => !mapping[f.key])) {
      setError(`Map at least ${requiredFields.map((f) => f.label).join(', ')} before importing.`);
      return;
    }
    setError('');
    setImporting(true);
    try {
      const cleanMapping = Object.fromEntries(Object.entries(mapping).filter(([, v]) => v));
      const res = await integrationApi.importFile(connectionId, entityType, file, cleanMapping);
      setResult(res);
      onImported();
    } catch (err) {
      setError(apiErrorMessage(err, 'Import failed.'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      title="Import from File"
      onClose={onClose}
      widthClass="max-w-lg"
      footer={
        file && !result ? (
          <>
            <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
            <Button size="sm" onClick={handleImport} loading={importing}>Import</Button>
          </>
        ) : (
          <Button size="sm" onClick={onClose}>{result ? 'Done' : 'Close'}</Button>
        )
      }
    >
      {result ? (
        <div className="text-center py-4 space-y-3">
          <div className="inline-flex h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center border border-emerald-200">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">{result.total} rows processed</p>
          <div className="grid grid-cols-2 gap-2 text-xs text-left bg-slate-50 rounded-xl p-3">
            <div>Created <span className="font-bold text-emerald-600">{result.created}</span></div>
            <div>Updated <span className="font-bold text-indigo-600">{result.updated}</span></div>
            <div>Unchanged <span className="font-bold text-slate-500">{result.skipped}</span></div>
            <div>Conflicts <span className="font-bold text-rose-600">{result.conflicts}</span></div>
          </div>
        </div>
      ) : !file ? (
        <div className="space-y-4">
          <div>
            <label className="block font-bold text-slate-500 uppercase tracking-wider text-[10.5px] mb-1">Entity Type</label>
            <Select value={entityType} onChange={(e) => setEntityType(e.target.value as 'item' | 'customer')}>
              <option value="item">Medicine / Item</option>
              <option value="customer">Customer</option>
            </Select>
          </div>
          <p className="text-xs text-slate-500">Upload the export from your other system (.xlsx, .xls, or .csv). Column names don't need to match — you'll map them next.</p>
          <label className="flex flex-col items-center justify-center gap-2 h-32 rounded-xl border-2 border-dashed border-slate-200 hover:border-indigo-300 cursor-pointer text-slate-400 hover:text-indigo-500 transition-colors">
            <Upload className="h-6 w-6" />
            <span className="text-xs font-semibold">{parsing ? 'Reading file…' : 'Click to choose a file'}</span>
            <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} disabled={parsing} />
          </label>
          {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs flex items-center gap-2"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {error}</div>}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">{columns.length} columns found. Map to {entityType === 'item' ? 'item' : 'customer'} fields:</p>
          {ENTITY_FIELDS[entityType].map((f) => (
            <div key={f.key} className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600 w-44 shrink-0">{f.label}{f.required && <span className="text-rose-500">*</span>}</span>
              <Select value={mapping[f.key] ?? ''} onChange={(e) => setMapping((m) => ({ ...m, [f.key]: e.target.value }))} className="flex-1">
                <option value="">— Skip —</option>
                {columns.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
          ))}
          {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        </div>
      )}
    </Modal>
  );
};

export default ImportFileModal;
