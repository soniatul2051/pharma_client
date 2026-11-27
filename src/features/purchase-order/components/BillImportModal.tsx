import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Upload, X, CheckCircle2, AlertTriangle, Loader2, Plus } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Field';
import { Badge } from '@/shared/ui/Badge';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Supplier, Medicine, BillLineCandidate, ExtractedBillLine } from '@/shared/types';
import * as purchaseOrderApi from '../api/purchaseOrder.api';
import type { ConfirmBillImportResult } from '../api/purchaseOrder.api';
import * as supplierApi from '@/features/supplier/api/supplier.api';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import { MedicineFormDrawer } from '@/features/medicine/pages/MedicineFormDrawer';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// Generic business-entity words that carry almost no distinguishing signal
// between two DIFFERENT suppliers (nearly every pharma distributor's name
// contains one of these) — stripped before comparing names so a shared
// "Pharma"/"Distributors" doesn't mask an otherwise completely different
// business, the same way generic dosage-form words ("TAB", "SYP") are
// already excluded from medicine-name matching on the backend.
const SUPPLIER_NAME_STOPWORDS = new Set([
  'pharma', 'pharmaceuticals', 'pharmaceutical', 'medical', 'medicals', 'medicos',
  'distributors', 'distributor', 'traders', 'trading', 'enterprises', 'enterprise',
  'agencies', 'agency', 'company', 'corporation', 'corp', 'co', 'pvt', 'private',
  'ltd', 'limited', 'and', 'the', 'stores', 'store',
]);

const significantSupplierWords = (name: string): Set<string> =>
  new Set(
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(' ')
      .filter((w) => w.length > 2 && !SUPPLIER_NAME_STOPWORDS.has(w)),
  );

/** Loose, generic name-overlap check — not tied to any specific supplier.
 *  Flags a likely mismatch (e.g. the wrong supplier picked from a dropdown)
 *  without blocking anything; the pharmacist reviews and decides. Only
 *  fires when both names actually have distinguishing words to compare. */
const supplierNameLooksMismatched = (selectedName: string, guess: string | null): boolean => {
  if (!guess) return false;
  const a = significantSupplierWords(selectedName);
  const b = significantSupplierWords(guess);
  if (a.size === 0 || b.size === 0) return false;
  const overlap = [...a].filter((w) => b.has(w)).length;
  return overlap / Math.min(a.size, b.size) < 0.5;
};

interface MatchedMedicine {
  _id: string;
  name: string;
  unit: string;
}

interface Row {
  productName: string;
  medicine: MatchedMedicine | null;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  include: boolean;
  // Read-only, as printed on the bill — shown so the pharmacist can verify
  // the AI read the row correctly; not sent to confirmBillImport (Batch has
  // no columns for these), but hsn/gstPercent seed a newly-created medicine.
  hsn: string | null;
  packSize: string | null;
  rate: number | null;
  discountPercent: number | null;
  // Free/Bonus/Scheme column exactly as printed (e.g. "11+1") — editable
  // text, shown as-is and not folded into Qty or any calculation.
  freeQuantity: string;
  sgstPercent: number | null;
  cgstPercent: number | null;
  gstPercent: number | null;
  amount: number | null;
}

const toRows = (lines: ExtractedBillLine[]): Row[] =>
  lines.map((l) => {
    const best = l.candidates[0] ?? null;
    return {
      productName: l.productName,
      medicine: best ? { _id: best._id, name: best.name, unit: best.unit } : null,
      batchNo: l.batchNo ?? '',
      expiryDate: l.expiryDate ?? '',
      quantity: l.quantity ?? 0,
      purchasePrice: l.purchasePrice ?? 0,
      sellingPrice: l.mrp ?? 0,
      include: !!best,
      hsn: l.hsn,
      packSize: l.packSize,
      rate: l.rate,
      discountPercent: l.discountPercent,
      freeQuantity: l.freeQuantity ?? '',
      sgstPercent: l.sgstPercent,
      cgstPercent: l.cgstPercent,
      gstPercent: l.gstPercent,
      amount: l.amount,
    };
  });

/** Per-row medicine matcher: quick-pick from the AI's candidates, a live
 *  search fallback, or create a new medicine on the spot (prefilled with the
 *  name read off the bill) when this product genuinely isn't in the system yet. */
const RowMedicinePicker: React.FC<{
  row: Row;
  candidates: BillLineCandidate[];
  onSelect: (m: MatchedMedicine) => void;
  onCreateNew: () => void;
}> = ({ row, candidates, onSelect, onCreateNew }) => {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  const { data: searchResults } = useQuery({
    queryKey: ['bill-import-medicine-search', search],
    queryFn: () => medicineApi.listMedicines({ search, limit: 6 }),
    enabled: search.trim().length >= 2,
  });

  if (row.medicine && !open) {
    return (
      <div className="flex items-center gap-1.5">
        <Badge tone="emerald">{row.medicine.name}</Badge>
        <button onClick={() => setOpen(true)} className="text-[10px] text-indigo-600 hover:underline">Change</button>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 min-w-[220px]">
      {candidates.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {candidates.map((c) => (
            <button
              key={c._id}
              onClick={() => { onSelect({ _id: c._id, name: c.name, unit: c.unit }); setOpen(false); }}
              className="text-[10.5px] px-1.5 py-0.5 rounded border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
            >
              {c.name}
            </button>
          ))}
        </div>
      )}
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search medicine…"
        className="py-1! px-2! text-xs"
      />
      {search.trim().length >= 2 && (
        <div className="border border-slate-200 rounded-lg bg-white max-h-32 overflow-y-auto">
          {searchResults?.docs.length ? (
            searchResults.docs.map((m: Medicine) => (
              <button
                key={m._id}
                onClick={() => { onSelect({ _id: m._id, name: m.name, unit: m.unit }); setSearch(''); setOpen(false); }}
                className="w-full text-left px-2 py-1 text-xs hover:bg-slate-50 border-b border-slate-100 last:border-0"
              >
                {m.name}
              </button>
            ))
          ) : (
            <div className="px-2 py-1.5 text-[11px] text-slate-400">No matches</div>
          )}
        </div>
      )}
      <button onClick={onCreateNew} className="flex items-center gap-1 text-[10.5px] text-indigo-600 hover:underline">
        <Plus className="h-2.5 w-2.5" /> Create "{row.productName}"
      </button>
    </div>
  );
};

export const BillImportModal: React.FC<{ onClose: () => void; onImported: () => void }> = ({ onClose, onImported }) => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [candidatesByRow, setCandidatesByRow] = useState<BillLineCandidate[][]>([]);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ConfirmBillImportResult | null>(null);
  const [createMedicineFor, setCreateMedicineFor] = useState<number | null>(null);
  const [extractedSupplierName, setExtractedSupplierName] = useState<string | null>(null);
  const [invoiceDiscount, setInvoiceDiscount] = useState<number | null>(null);

  const { data: supplierResults } = useQuery({
    queryKey: ['bill-import-supplier-search', supplierSearch],
    queryFn: () => supplierApi.listSuppliers({ search: supplierSearch, limit: 8 }),
    enabled: supplierSearch.trim().length >= 2,
  });

  const updateRow = (i: number, patch: Partial<Row>) =>
    setRows((prev) => (prev ? prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)) : prev));

  const handleExtract = async () => {
    if (files.length === 0) { setError('Choose at least one bill image or PDF first.'); return; }
    setError('');
    setExtracting(true);
    try {
      const res = await purchaseOrderApi.extractBill(files);
      const dup = (res as { duplicateWarning?: { isDuplicate: boolean; message?: string } }).duplicateWarning;
      if (dup?.isDuplicate && dup.message) {
        setError(dup.message);
      }
      setRows(toRows(res.lines));
      setCandidatesByRow(res.lines.map((l) => l.candidates));
      setExtractedSupplierName(res.supplierNameGuess);
      setInvoiceDiscount(res.invoiceDiscount);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not read this bill.'));
    } finally {
      setExtracting(false);
    }
  };

  const handleConfirm = async () => {
    if (!supplier) { setError('Select a supplier.'); return; }
    if (!activeBranchId) { setError('No active branch selected.'); return; }
    if (!rows) return;
    const included = rows.filter((r) => r.include);
    if (included.length === 0) { setError('Include at least one row.'); return; }
    if (included.some((r) => !r.medicine)) { setError('Every included row needs a matched medicine.'); return; }
    if (included.some((r) => !r.batchNo.trim() || !r.expiryDate || !r.quantity)) {
      setError('Every included row needs a batch no, expiry, and quantity.');
      return;
    }
    setError('');
    setConfirming(true);
    try {
      const res = await purchaseOrderApi.confirmBillImport({
        supplierId: supplier._id,
        branchId: activeBranchId,
        items: included.map((r) => ({
          medicineId: r.medicine!._id,
          batchNo: r.batchNo,
          expiryDate: r.expiryDate,
          quantity: r.quantity,
          purchasePrice: r.purchasePrice,
          sellingPrice: r.sellingPrice,
          freeQuantity: r.freeQuantity || undefined,
        })),
      });
      setResult(res);
      if (res.created > 0) {
        toast.success(`Imported ${res.created} bill line${res.created === 1 ? '' : 's'}`);
        onImported();
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'Import failed.'));
    } finally {
      setConfirming(false);
    }
  };

  // Sanity-check numbers meant to line up with what the physical invoice
  // actually charges. Built from each line's own printed Amount (what the
  // bill actually totals that row at) rather than re-deriving qty×purchase
  // price, which silently drops any per-line rounding/quirks the bill
  // itself has. quantity×purchasePrice is only a fallback for a row whose
  // Amount the model genuinely couldn't read.
  //
  // An invoice-level discount (e.g. "Sch. Disc.") applies to the bill as a
  // whole, not to any one line — apportioned here across included rows by
  // their share of the line-amount total, then GST is computed on each
  // row's own post-discount taxable amount at its own gstPercent, since
  // different rows can carry different GST rates.
  const includedRows = rows?.filter((r) => r.include) ?? [];
  const lineAmount = (r: Row) => r.amount ?? r.quantity * r.purchasePrice;
  const totalLineAmount = includedRows.reduce((s, r) => s + lineAmount(r), 0);
  const discount = invoiceDiscount ?? 0;
  const subtotal = Math.max(0, totalLineAmount - discount);
  const gstTotal = includedRows.reduce((s, r) => {
    const amt = lineAmount(r);
    const discountShare = totalLineAmount > 0 ? (amt / totalLineAmount) * discount : 0;
    const taxable = Math.max(0, amt - discountShare);
    return s + (taxable * (r.gstPercent ?? 0)) / 100;
  }, 0);
  const grandTotal = subtotal + gstTotal;
  const supplierMismatch =
    !!supplier && supplierNameLooksMismatched(supplier.name, extractedSupplierName);

  return (
    <>
      <Modal
        title="Import from Bill"
        onClose={onClose}
        widthClass="max-w-7xl"
        footer={
          result ? (
            <Button size="sm" onClick={onClose}>Done</Button>
          ) : rows ? (
            <>
              <Button variant="secondary" size="sm" onClick={onClose} disabled={confirming}>Cancel</Button>
              <Button size="sm" onClick={handleConfirm} loading={confirming}>
                Confirm & Add {rows.filter((r) => r.include).length} Item{rows.filter((r) => r.include).length === 1 ? '' : 's'}
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
              <Button size="sm" onClick={handleExtract} loading={extracting} disabled={files.length === 0 || !supplier}>Read Bill</Button>
            </>
          )
        }
      >
        {result ? (
          <div className="text-center py-4 space-y-3">
            <div className="inline-flex h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center border border-emerald-200">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">Imported {result.created} of {result.created + result.failed} bill lines</p>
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
            <p className="text-xs text-slate-500">Upload photo(s)/screenshot(s) or a PDF of a supplier bill — for a multi-page bill, select every page at once. An AI reads the line items so you don't have to retype them. Every row is reviewed before anything is added to stock.</p>

            <div>
              <div className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Supplier</div>
              {supplier ? (
                <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{supplier.name}</div>
                    <div className="text-[11px] text-slate-400">{supplier.supplierId}</div>
                  </div>
                  <button onClick={() => setSupplier(null)} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
                </div>
              ) : (
                <div className="relative">
                  <Input value={supplierSearch} onChange={(e) => setSupplierSearch(e.target.value)} placeholder="Search supplier by name…" />
                  {supplierResults && supplierResults.docs.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                      {supplierResults.docs.map((s) => (
                        <button key={s._id} onClick={() => { setSupplier(s); setSupplierSearch(''); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                          <div className="text-sm font-semibold text-slate-800">{s.name}</div>
                          <div className="text-[11px] text-slate-400">{s.supplierId}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="flex flex-col items-center justify-center gap-2 h-32 rounded-xl border-2 border-dashed border-slate-200 hover:border-indigo-300 cursor-pointer text-slate-400 hover:text-indigo-500 transition-colors">
                <Upload className="h-6 w-6" />
                <span className="text-xs font-semibold">
                  {files.length > 0 ? `${files.length} file${files.length === 1 ? '' : 's'} selected` : 'Click to choose bill photos or PDF(s) — select all pages at once'}
                </span>
                <span className="text-[10.5px] text-slate-400">JPG, PNG, WEBP, PDF — multiple pages/photos of the same bill are combined into one read</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                />
              </label>
              {files.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {files.map((f, i) => (
                    <span key={`${f.name}-${i}`} className="flex items-center gap-1 text-[10.5px] px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-600">
                      {f.name}
                      <button
                        type="button"
                        onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs flex items-center gap-2"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {error}</div>}
            {extracting && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading the bill — this can take a few seconds…
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
            <p className="text-xs text-slate-500">
              {rows.length} line{rows.length === 1 ? '' : 's'} read from the bill for <span className="font-semibold text-slate-700">{supplier?.name}</span>. Review each row — unmatched products need a medicine selected before they can be imported.
            </p>
            {supplierMismatch && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-xs flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                This bill looks like it's from <span className="font-semibold">"{extractedSupplierName}"</span>, not the selected supplier <span className="font-semibold">"{supplier?.name}"</span> — double-check before confirming.
              </div>
            )}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['', 'Bill Product / Match', 'HSN', 'Pack', 'Batch', 'Expiry', 'Qty', 'Free', 'Rate', 'Dis%', 'Net Rate', 'MRP', 'SGST%', 'CGST%', 'Amount'].map((h) => (
                      <th key={h} className="text-left px-2.5 py-2 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, i) => (
                    <tr key={i} className={!row.include ? 'opacity-50' : ''}>
                      <td className="px-2.5 py-2 align-top">
                        <input type="checkbox" checked={row.include} onChange={(e) => updateRow(i, { include: e.target.checked })} className="mt-1" />
                      </td>
                      <td className="px-2.5 py-2 align-top">
                        <div className="text-[11px] text-slate-400 mb-1">{row.productName}</div>
                        <RowMedicinePicker
                          row={row}
                          candidates={candidatesByRow[i] ?? []}
                          onSelect={(m) => updateRow(i, { medicine: m, include: true })}
                          onCreateNew={() => setCreateMedicineFor(i)}
                        />
                      </td>
                      {/* As printed on the bill — reference only, not sent to confirmBillImport (Batch has no HSN/Pack/Rate/Dis/tax columns); HSN + combined GST% seed a newly-created medicine instead. */}
                      <td className="px-2.5 py-2 align-top w-20 text-xs text-slate-500 whitespace-nowrap">{row.hsn ?? '—'}</td>
                      <td className="px-2.5 py-2 align-top w-20 text-xs text-slate-500 whitespace-nowrap">{row.packSize ?? '—'}</td>
                      <td className="px-2.5 py-2 align-top w-36">
                        <Input value={row.batchNo} onChange={(e) => updateRow(i, { batchNo: e.target.value })} className="py-1! px-2! text-xs" />
                      </td>
                      <td className="px-2.5 py-2 align-top w-36">
                        <Input type="date" value={row.expiryDate} onChange={(e) => updateRow(i, { expiryDate: e.target.value })} className="py-1! px-2! text-xs" />
                      </td>
                      <td className="px-2.5 py-2 align-top w-20">
                        <Input type="number" min={0} value={row.quantity} onChange={(e) => updateRow(i, { quantity: Number(e.target.value) })} className="py-1! px-2! text-xs" />
                      </td>
                      <td className="px-2.5 py-2 align-top w-20">
                        <Input value={row.freeQuantity} onChange={(e) => updateRow(i, { freeQuantity: e.target.value })} placeholder="—" className="py-1! px-2! text-xs" />
                      </td>
                      <td className="px-2.5 py-2 align-top w-20 text-xs text-slate-500 whitespace-nowrap">{row.rate != null ? currency(row.rate) : '—'}</td>
                      <td className="px-2.5 py-2 align-top w-16 text-xs text-slate-500 whitespace-nowrap">{row.discountPercent != null ? `${row.discountPercent}%` : '—'}</td>
                      <td className="px-2.5 py-2 align-top w-28">
                        <Input type="number" min={0} value={row.purchasePrice} onChange={(e) => updateRow(i, { purchasePrice: Number(e.target.value) })} className="py-1! px-2! text-xs" />
                      </td>
                      <td className="px-2.5 py-2 align-top w-28">
                        <Input type="number" min={0} value={row.sellingPrice} onChange={(e) => updateRow(i, { sellingPrice: Number(e.target.value) })} className="py-1! px-2! text-xs" />
                      </td>
                      <td className="px-2.5 py-2 align-top w-16 text-xs text-slate-500 whitespace-nowrap">{row.sgstPercent != null ? `${row.sgstPercent}%` : '—'}</td>
                      <td className="px-2.5 py-2 align-top w-16 text-xs text-slate-500 whitespace-nowrap">{row.cgstPercent != null ? `${row.cgstPercent}%` : '—'}</td>
                      <td className="px-2.5 py-2 align-top w-24 text-xs text-slate-500 whitespace-nowrap">{row.amount != null ? currency(row.amount) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap justify-end items-center gap-4 text-xs text-slate-500">
              {invoiceDiscount != null && invoiceDiscount > 0 && (
                <span>Invoice discount: <span className="font-semibold text-slate-700">-{currency(invoiceDiscount)}</span></span>
              )}
              <span>Subtotal: <span className="font-semibold text-slate-700">{currency(subtotal)}</span></span>
              <span>Est. GST: <span className="font-semibold text-slate-700">{currency(gstTotal)}</span></span>
              <span>Est. total (incl. GST) — compare to the bill's grand total: <span className="font-bold text-slate-800">{currency(grandTotal)}</span></span>
            </div>
          </div>
        )}
      </Modal>

      {createMedicineFor !== null && (
        <MedicineFormDrawer
          initialName={rows?.[createMedicineFor]?.productName}
          initialHsnCode={rows?.[createMedicineFor]?.hsn ?? undefined}
          initialGstPercent={rows?.[createMedicineFor]?.gstPercent ?? undefined}
          onClose={() => setCreateMedicineFor(null)}
          onSaved={(saved) => {
            updateRow(createMedicineFor, { medicine: { _id: saved._id, name: saved.name, unit: saved.unit }, include: true });
            setCreateMedicineFor(null);
          }}
        />
      )}
    </>
  );
};

export default BillImportModal;
