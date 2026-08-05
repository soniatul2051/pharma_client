import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, Upload, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as invoiceApi from '../api/invoice.api';
import type { BulkImportResult } from '../api/invoice.api';

type SheetRow = Record<string, unknown>;

const FIELD_KEYS = [
  'medicineName',
  'quantity',
  'discountPct',
  'customerName',
  'customerPhone',
  'paymentMode',
  'amountPaid',
  'prescriptionNo',
  'doctorName',
  'buyerIdProof',
] as const;
type FieldKey = (typeof FIELD_KEYS)[number];
const FIELD_LABELS: Record<FieldKey, string> = {
  medicineName: 'Medicine Name',
  quantity: 'Quantity',
  discountPct: 'Discount %',
  customerName: 'Customer Name',
  customerPhone: 'Customer Phone',
  paymentMode: 'Payment Mode (cash/upi/card/credit/wallet)',
  amountPaid: 'Amount Paid',
  prescriptionNo: 'Prescription No',
  doctorName: 'Doctor Name',
  buyerIdProof: 'Buyer ID Proof',
};
const REQUIRED_FIELDS: FieldKey[] = ['medicineName', 'quantity'];

const guessColumn = (columns: string[], field: FieldKey): string => {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
  const match = columns.find((c) => norm(c) === norm(field));
  return match ?? '';
};

interface Props {
  branchId: string;
  onClose: () => void;
  onImported: () => void;
}

export const InvoiceBulkImportModal: React.FC<Props> = ({ branchId, onClose, onImported }) => {
  const [rows, setRows] = useState<SheetRow[] | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<FieldKey, string>>(
    Object.fromEntries(FIELD_KEYS.map((k) => [k, ''])) as Record<FieldKey, string>,
  );
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<BulkImportResult | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setResult(null);
    setParsing(true);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const parsed = XLSX.utils.sheet_to_json<SheetRow>(sheet, { defval: '' });
      if (parsed.length === 0) {
        setError('No rows found in this file.');
        setParsing(false);
        return;
      }
      const cols = Object.keys(parsed[0]);
      setColumns(cols);
      setMapping(Object.fromEntries(FIELD_KEYS.map((k) => [k, guessColumn(cols, k)])) as Record<FieldKey, string>);
      setRows(parsed);
    } catch {
      setError('Could not read this file. Use a .xlsx, .xls, or .csv export.');
    } finally {
      setParsing(false);
    }
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        'Medicine Name': 'Paracetamol 500mg',
        Quantity: 2,
        'Discount %': 0,
        'Customer Name': 'Ramesh Kumar',
        'Customer Phone': '9900990099',
        'Payment Mode': 'cash',
        'Amount Paid': 40,
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Invoices');
    XLSX.writeFile(wb, 'invoice-import-template.xlsx');
  };

  const handleImport = async () => {
    if (!rows || REQUIRED_FIELDS.some((f) => !mapping[f])) {
      setError('Map at least Medicine Name and Quantity before importing.');
      return;
    }
    setError('');
    setImporting(true);
    try {
      const mapped = rows.map((r) => ({
        medicineName: String(r[mapping.medicineName] ?? '').trim(),
        quantity: Number(r[mapping.quantity]) || 0,
        discountPct: mapping.discountPct ? Number(r[mapping.discountPct]) || undefined : undefined,
        customerName: mapping.customerName ? String(r[mapping.customerName] ?? '').trim() || undefined : undefined,
        customerPhone: mapping.customerPhone ? String(r[mapping.customerPhone] ?? '').trim() || undefined : undefined,
        paymentMode: mapping.paymentMode ? String(r[mapping.paymentMode] ?? '').trim() || undefined : undefined,
        amountPaid: mapping.amountPaid ? Number(r[mapping.amountPaid]) || undefined : undefined,
        prescriptionNo: mapping.prescriptionNo ? String(r[mapping.prescriptionNo] ?? '').trim() || undefined : undefined,
        doctorName: mapping.doctorName ? String(r[mapping.doctorName] ?? '').trim() || undefined : undefined,
        buyerIdProof: mapping.buyerIdProof ? String(r[mapping.buyerIdProof] ?? '').trim() || undefined : undefined,
      }));
      const res = await invoiceApi.bulkImportInvoices(branchId, mapped);
      setResult(res);
      if (res.created > 0) onImported();
    } catch (err) {
      setError(apiErrorMessage(err, 'Import failed.'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      title="Bulk Import Invoices"
      onClose={onClose}
      widthClass="max-w-lg"
      footer={
        rows && !result ? (
          <>
            <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
            <Button size="sm" onClick={handleImport} loading={importing}>Import {rows.length} Rows</Button>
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
          <p className="text-sm font-bold text-slate-800">Imported {result.created} of {result.created + result.failed} invoices</p>
          {result.errors.length > 0 && (
            <div className="text-left bg-amber-50 border border-amber-200 rounded-lg p-3 max-h-40 overflow-y-auto space-y-1">
              {result.errors.map((e, i) => (
                <p key={i} className="text-[11px] text-amber-700"><span className="font-semibold">Row {e.row}:</span> {e.message}</p>
              ))}
            </div>
          )}
        </div>
      ) : !rows ? (
        <div className="space-y-4">
          <p className="text-xs text-slate-500">
            Upload a .xlsx, .xls, or .csv file. Each row creates one invoice with a single line item — the exact same
            FEFO batch draw, GST, and narcotics rules as a normal sale. Column names don't need to match exactly — you'll
            map them next.
          </p>
          <label className="flex flex-col items-center justify-center gap-2 h-32 rounded-xl border-2 border-dashed border-slate-200 hover:border-indigo-300 cursor-pointer text-slate-400 hover:text-indigo-500 transition-colors">
            <Upload className="h-6 w-6" />
            <span className="text-xs font-semibold">{parsing ? 'Reading file…' : 'Click to choose a file'}</span>
            <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} disabled={parsing} />
          </label>
          <button type="button" onClick={downloadTemplate} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 mx-auto">
            <Download className="h-3.5 w-3.5" /> Download template
          </button>
          {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs flex items-center gap-2"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {error}</div>}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">{rows.length} rows found. Map columns to invoice fields:</p>
          {FIELD_KEYS.map((field) => (
            <div key={field} className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600 w-40 shrink-0">
                {FIELD_LABELS[field]}
                {REQUIRED_FIELDS.includes(field) && <span className="text-rose-500">*</span>}
              </span>
              <Select value={mapping[field]} onChange={(e) => setMapping((m) => ({ ...m, [field]: e.target.value }))} className="flex-1">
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

export default InvoiceBulkImportModal;
