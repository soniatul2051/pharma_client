import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  RefreshCw,
  Save,
  XCircle,
  FileText,
  ExternalLink,
  Search,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Input, Select, FormField } from '@/shared/ui/Field';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as supplierApi from '@/features/supplier/api/supplier.api';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as branchApi from '@/features/branch/api/branch.api';
import * as aiBillImportApi from '../api/aiBillImport.api';
import type {
  AiBillImportMode,
  AiBillImportRecord,
  AiBillImportMedicineRow,
} from '../api/aiBillImport.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const matchBadge = (row: AiBillImportMedicineRow) => {
  if (row.matchClassification === 'exact_match') return <Badge tone="emerald">Exact Match</Badge>;
  if (row.matchClassification === 'possible_match') return <Badge tone="amber">Possible Match</Badge>;
  if (row.matchClassification === 'manual_review_required') return <Badge tone="rose">Review Required</Badge>;
  return <Badge tone="indigo">New Medicine</Badge>;
};

const toDateInputValue = (raw?: string | null): string => {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  return '';
};

interface Props {
  record: AiBillImportRecord;
  localPreviewUrls?: string[];
  onUpdated: (rec: AiBillImportRecord) => void;
  onCancelled: () => void;
}

export const ExtractionReviewWorkspace: React.FC<Props> = ({ record, localPreviewUrls, onUpdated, onCancelled }) => {
  const [importMode, setImportMode] = useState<AiBillImportMode>(record.importMode || 'supplier_purchase');
  const [branchId, setBranchId] = useState<string>(
    typeof record.branchId === 'string' ? record.branchId : record.branchId._id,
  );
  const [supplierId, setSupplierId] = useState<string>(
    record.supplier.matchedSupplierId
      ? typeof record.supplier.matchedSupplierId === 'string'
        ? record.supplier.matchedSupplierId
        : record.supplier.matchedSupplierId._id
      : '',
  );
  const [createSupplierIfMissing, setCreateSupplierIfMissing] = useState<boolean>(
    Boolean(record.supplier.createNewSupplier && !record.supplier.matchedSupplierId),
  );
  const [invoiceNumber, setInvoiceNumber] = useState(record.invoice.invoiceNumber ?? '');
  const [invoiceDate, setInvoiceDate] = useState(toDateInputValue(record.invoice.invoiceDate));
  const [grandTotal, setGrandTotal] = useState<string>(
    record.invoice.grandTotal != null ? String(record.invoice.grandTotal) : '',
  );
  const [rows, setRows] = useState<AiBillImportMedicineRow[]>(record.medicines ?? []);
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [bulkGst, setBulkGst] = useState('');
  const [searchRowId, setSearchRowId] = useState<string | null>(null);
  const [medSearch, setMedSearch] = useState('');
  const [allowDuplicateOverride, setAllowDuplicateOverride] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const { data: suppliersData } = useQuery({
    queryKey: ['suppliers-all'],
    queryFn: () => supplierApi.listSuppliers({ limit: 200 }),
  });
  const { data: branches } = useQuery({
    queryKey: ['branches'],
    queryFn: branchApi.listBranches,
  });
  const { data: medSearchResults } = useQuery({
    queryKey: ['medicine-picker-search', medSearch],
    queryFn: () => medicineApi.listMedicines({ search: medSearch, limit: 15 }),
    enabled: Boolean(searchRowId && medSearch.trim().length >= 2),
  });

  const suppliers = suppliersData?.docs ?? [];

  const summary = useMemo(() => {
    const included = rows.filter((r) => r.include);
    const totalQty = included.reduce((s, r) => s + (r.quantity ?? 0) * (r.conversionFactor || 1), 0);
    const totalValue = included.reduce(
      (s, r) => s + (r.lineTotal ?? (r.quantity ?? 0) * (r.purchaseRate ?? r.rate ?? 0)),
      0,
    );
    return {
      total: rows.length,
      exactMatched: rows.filter((r) => r.matchClassification === 'exact_match').length,
      newMedicines: rows.filter((r) => !r.selectedMedicineId && !r.adoptGlobalMedicineId).length,
      existingBatches: rows.filter((r) => r.batchStatus === 'existing_batch').length,
      newBatches: rows.filter((r) => r.batchStatus === 'new_batch').length,
      manualReview: rows.filter(
        (r) =>
          r.requiresReview ||
          r.unitConversionRequired ||
          (r.matchClassification === 'possible_match' && !r.matchConfirmed),
      ).length,
      totalQty: Math.round(totalQty * 100) / 100,
      totalValue: Math.round(totalValue * 100) / 100,
      invoiceGrandTotal: Number(grandTotal) || 0,
    };
  }, [rows, grandTotal]);

  const updateRow = (rowId: string, patch: Partial<AiBillImportMedicineRow>) => {
    setRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  };

  const addEmptyRow = () => {
    setRows((prev) => [
      ...prev,
      {
        rowId: `new-${Date.now()}`,
        medicineName: '',
        brandName: null,
        manufacturer: null,
        genericName: null,
        strength: null,
        dosageForm: null,
        packSize: null,
        hsnCode: null,
        batchNumber: '',
        manufacturingDate: null,
        expiryDate: '',
        expiryDateRaw: null,
        quantity: 1,
        freeQuantity: 0,
        freeQuantityRaw: null,
        rate: null,
        purchaseRate: 0,
        mrp: 0,
        discountPercentage: null,
        discountAmount: null,
        taxableAmount: null,
        gstPercentage: 12,
        cgst: null,
        sgst: null,
        igst: null,
        lineTotal: 0,
        sourcePage: activeFileIdx + 1,
        confidence: 1,
        requiresReview: false,
        isExpired: false,
        warnings: [],
        matchClassification: 'new_medicine',
        batchStatus: 'new_batch',
        createNewMedicine: true,
        candidates: [],
        conversionFactor: 1,
        unitConversionRequired: false,
        unitConversionConfirmed: true,
        include: true,
      },
    ]);
  };

  const handleSelectAllValid = () => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        include: Boolean(r.medicineName && r.batchNumber && r.expiryDate && (r.quantity ?? 0) > 0 && !r.isExpired),
      })),
    );
  };

  const handleBulkGst = () => {
    const val = Number(bulkGst);
    if (!Number.isFinite(val) || val < 0) return;
    setRows((prev) => prev.map((r) => (r.include ? { ...r, gstPercentage: val } : r)));
    toast.success(`Applied ${val}% GST to selected rows`);
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const updated = await aiBillImportApi.updateReview(record._id, {
        importMode,
        branchId,
        supplier: {
          ...record.supplier,
          matchedSupplierId: supplierId || null,
          createNewSupplier: createSupplierIfMissing,
        },
        invoice: {
          ...record.invoice,
          invoiceNumber: invoiceNumber || null,
          invoiceDate: invoiceDate || null,
          grandTotal: grandTotal ? Number(grandTotal) : null,
        },
        medicines: rows,
      });
      onUpdated(updated);
      toast.success('Draft saved');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save draft'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async () => {
    setConfirming(true);
    try {
      await aiBillImportApi.updateReview(record._id, {
        importMode,
        branchId,
        supplier: {
          ...record.supplier,
          matchedSupplierId: supplierId || null,
          createNewSupplier: createSupplierIfMissing,
        },
        invoice: {
          ...record.invoice,
          invoiceNumber: invoiceNumber || null,
          invoiceDate: invoiceDate || null,
          grandTotal: grandTotal ? Number(grandTotal) : null,
        },
        medicines: rows,
      });
      const idempotencyKey = `ai-bill-confirm-${record._id}-${Date.now()}`;
      const confirmed = await aiBillImportApi.confirmImport(
        record._id,
        {
          importMode,
          branchId,
          supplierId: supplierId || undefined,
          createSupplierIfMissing,
          allowDuplicateOverride,
        },
        idempotencyKey,
      );
      onUpdated(confirmed);
      toast.success('Inventory updated from AI Bill Import!');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to confirm inventory import'));
    } finally {
      setConfirming(false);
    }
  };

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const retried = await aiBillImportApi.retryImport(record._id);
      setRows(retried.medicines ?? []);
      onUpdated(retried);
      toast.success('Extraction retried');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Retry failed'));
    } finally {
      setRetrying(false);
    }
  };

  const handleCancel = async () => {
    try {
      await aiBillImportApi.cancelImport(record._id);
      toast.success('Import cancelled');
      onCancelled();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not cancel import'));
    }
  };

  const activeFile = record.files[activeFileIdx];

  return (
    <div className="space-y-4">
      {record.duplicateWarning?.isDuplicate && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-amber-900 font-medium">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>{record.duplicateWarning.reason}</span>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-amber-900 cursor-pointer">
            <input
              type="checkbox"
              checked={allowDuplicateOverride}
              onChange={(e) => setAllowDuplicateOverride(e.target.checked)}
              className="accent-amber-600"
            />
            Override duplicate warning
          </label>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {[
          ['Extracted', String(summary.total)],
          ['Exact Matched', String(summary.exactMatched)],
          ['New Medicines', String(summary.newMedicines)],
          ['Existing Batches', String(summary.existingBatches)],
          ['New Batches', String(summary.newBatches)],
          ['Needs Review', String(summary.manualReview)],
          ['Selected Qty', String(summary.totalQty)],
          ['Import Value', currency(summary.totalValue)],
        ].map(([label, val]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="text-[10.5px] font-semibold text-slate-400 uppercase">{label}</div>
            <div className="text-sm font-bold text-slate-800 mt-0.5">{val}</div>
          </div>
        ))}
      </div>

      {/* Mode & Header Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
        <FormField label="Import Mode">
          <Select value={importMode} onChange={(e) => setImportMode(e.target.value as AiBillImportMode)}>
            <option value="supplier_purchase">Supplier Purchase Invoice</option>
            <option value="opening_stock">Existing Stock / Opening Inventory</option>
          </Select>
        </FormField>
        <FormField label="Target Branch">
          <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            {(branches ?? []).map((b) => (
              <option key={b._id} value={b._id}>{b.name}</option>
            ))}
          </Select>
        </FormField>
        {importMode === 'supplier_purchase' && (
          <FormField label="Supplier">
            <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">
                {record.supplier.name ? `Auto-create: ${record.supplier.name}` : 'Select supplier…'}
              </option>
              {suppliers.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </Select>
          </FormField>
        )}
        <FormField label="Invoice Number">
          <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="INV-..." />
        </FormField>
        <FormField label="Invoice Date / Grand Total">
          <div className="flex gap-2">
            <Input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
            <Input
              type="number"
              value={grandTotal}
              onChange={(e) => setGrandTotal(e.target.value)}
              placeholder="Total ₹"
            />
          </div>
        </FormField>
      </div>

      {importMode === 'supplier_purchase' && !supplierId && record.supplier.name && (
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 px-1">
          <input
            type="checkbox"
            checked={createSupplierIfMissing}
            onChange={(e) => setCreateSupplierIfMissing(e.target.checked)}
            className="accent-indigo-600"
          />
          Create new supplier "{record.supplier.name}"{record.supplier.gstin ? ` (GSTIN: ${record.supplier.gstin})` : ''} on confirm
        </label>
      )}

      {/* Side-by-Side Viewer + Editable Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Original Bill Preview */}
        <div className="xl:col-span-4 rounded-2xl border border-slate-200 bg-white p-3 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">Original Invoice</span>
            <div className="flex items-center gap-1">
              {record.files.map((f, idx) => (
                <button
                  key={`${f.sha256}-${idx}`}
                  onClick={() => setActiveFileIdx(idx)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold ${
                    activeFileIdx === idx ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  P{idx + 1}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const previewSrc = localPreviewUrls?.[activeFileIdx] || activeFile?.signedUrl || null;
            return (
              <>
                <div className="h-[480px] rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center">
                  {previewSrc ? (
                    activeFile?.mimeType === 'application/pdf' ? (
                      <iframe src={previewSrc} title={activeFile.originalName} className="w-full h-full border-0" />
                    ) : (
                      <img
                        src={previewSrc}
                        alt={activeFile?.originalName ?? 'Invoice preview'}
                        className="max-h-full max-w-full object-contain"
                        style={{ transform: `rotate(${activeFile?.rotationDegrees || 0}deg)` }}
                      />
                    )
                  ) : (
                    <div className="text-center text-xs text-slate-400 p-4">
                      <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      Preview unavailable (bill not stored remotely)
                    </div>
                  )}
                </div>
                {previewSrc && (
                  <a
                    href={previewSrc}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open original file in new tab
                  </a>
                )}
              </>
            );
          })()}
        </div>

        {/* Right: Editable Medicine Table */}
        <div className="xl:col-span-8 rounded-2xl border border-slate-200 bg-white p-3 flex flex-col gap-3 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button size="xs" variant="secondary" icon={CheckCircle2} onClick={handleSelectAllValid}>
                Select All Valid
              </Button>
              <Button size="xs" variant="secondary" icon={Plus} onClick={addEmptyRow}>
                Add Row
              </Button>
            </div>
            <div className="flex items-center gap-1.5">
              <Input
                value={bulkGst}
                onChange={(e) => setBulkGst(e.target.value)}
                placeholder="Bulk GST %"
                className="w-24 h-8 text-xs"
              />
              <Button size="xs" variant="secondary" onClick={handleBulkGst}>
                Apply GST
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[480px]">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-50 z-10 border-b border-slate-200">
                <tr>
                  <th className="p-2 text-left">Use</th>
                  <th className="p-2 text-left min-w-[180px]">Product & Match</th>
                  <th className="p-2 text-left min-w-[95px]">Batch</th>
                  <th className="p-2 text-left min-w-[115px]">Expiry</th>
                  <th className="p-2 text-left min-w-[90px]">HSN</th>
                  <th className="p-2 text-left w-20">Qty / Free</th>
                  <th className="p-2 text-left w-24">Pack / Conv</th>
                  <th className="p-2 text-left w-28">N.Rate / Rate / MRP</th>
                  <th className="p-2 text-left w-16">Dis %</th>
                  <th className="p-2 text-left w-24">GST / S+C</th>
                  <th className="p-2 text-left w-24">Amount</th>
                  <th className="p-2 text-left">Status</th>
                  <th className="p-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.rowId} className={row.requiresReview || row.isExpired ? 'bg-amber-50/40' : ''}>
                    <td className="p-2 align-top">
                      <input
                        type="checkbox"
                        checked={row.include}
                        onChange={(e) => updateRow(row.rowId, { include: e.target.checked })}
                        className="accent-indigo-600 mt-1"
                      />
                    </td>
                    <td className="p-2 align-top space-y-1">
                      <Input
                        value={row.medicineName}
                        onChange={(e) => updateRow(row.rowId, { medicineName: e.target.value })}
                        className="h-7 text-xs font-semibold"
                      />
                      <div className="flex flex-wrap items-center gap-1">
                        {matchBadge(row)}
                        {row.selectedMedicineName && (
                          <span className="text-[11px] text-emerald-700 font-medium truncate max-w-[150px]">
                            → {row.selectedMedicineName}
                          </span>
                        )}
                        {row.matchClassification === 'possible_match' && !row.matchConfirmed && (
                          <button
                            type="button"
                            onClick={() => updateRow(row.rowId, { matchConfirmed: true })}
                            title="The AI is not sure this is the same medicine. Confirm it, or use Match to pick another."
                            className="text-[11px] font-semibold text-amber-700 hover:underline"
                          >
                            Confirm match
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSearchRowId(searchRowId === row.rowId ? null : row.rowId);
                            setMedSearch(row.medicineName.split(' ')[0] || '');
                          }}
                          className="text-[11px] text-indigo-600 hover:underline inline-flex items-center gap-0.5"
                        >
                          <Search className="h-3 w-3" /> Match
                        </button>
                      </div>

                      {searchRowId === row.rowId && (
                        <div className="mt-1 rounded-lg border border-indigo-200 bg-indigo-50/40 p-2 space-y-1.5">
                          <Input
                            value={medSearch}
                            onChange={(e) => setMedSearch(e.target.value)}
                            placeholder="Search tenant catalog…"
                            className="h-7 text-xs bg-white"
                          />
                          <div className="max-h-28 overflow-y-auto space-y-1">
                            {row.candidates.map((c) => (
                              <button
                                key={`${c.source}-${c.id}`}
                                type="button"
                                onClick={() => {
                                  updateRow(row.rowId, {
                                    selectedMedicineId: c.source === 'tenant' ? c.id : null,
                                    adoptGlobalMedicineId: c.source === 'global' ? c.id : null,
                                    selectedMedicineName: c.name,
                                    selectedMedicineUnit: c.unit,
                                    createNewMedicine: false,
                                    matchClassification: 'exact_match',
                                    matchConfirmed: true,
                                  });
                                  setSearchRowId(null);
                                }}
                                className="w-full text-left px-2 py-1 rounded bg-white hover:bg-indigo-100 text-[11px] flex justify-between"
                              >
                                <span className="truncate font-medium">{c.name}</span>
                                <span className="text-slate-400 ml-1 shrink-0">
                                  {c.source === 'global' ? 'Global DB' : 'Catalog'}
                                </span>
                              </button>
                            ))}
                            {(medSearchResults?.docs ?? []).map((m) => (
                              <button
                                key={m._id}
                                type="button"
                                onClick={() => {
                                  updateRow(row.rowId, {
                                    selectedMedicineId: m._id,
                                    adoptGlobalMedicineId: null,
                                    selectedMedicineName: m.name,
                                    selectedMedicineUnit: m.unit,
                                    createNewMedicine: false,
                                    matchClassification: 'exact_match',
                                    matchConfirmed: true,
                                  });
                                  setSearchRowId(null);
                                }}
                                className="w-full text-left px-2 py-1 rounded bg-white hover:bg-indigo-100 text-[11px] flex justify-between"
                              >
                                <span className="truncate font-medium">{m.name}</span>
                                <span className="text-slate-400 ml-1 shrink-0">{m.unit}</span>
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                updateRow(row.rowId, {
                                  selectedMedicineId: null,
                                  adoptGlobalMedicineId: null,
                                  selectedMedicineName: null,
                                  createNewMedicine: true,
                                  matchClassification: 'new_medicine',
                                  matchConfirmed: true,
                                });
                                setSearchRowId(null);
                              }}
                              className="w-full text-left px-2 py-1 rounded bg-indigo-600 text-white text-[11px] font-semibold"
                            >
                              + Create as new tenant medicine
                            </button>
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="p-2 align-top">
                      <Input
                        value={row.batchNumber ?? ''}
                        onChange={(e) => updateRow(row.rowId, { batchNumber: e.target.value })}
                        className="h-7 text-xs"
                        placeholder="Batch"
                      />
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {row.batchStatus === 'existing_batch' ? 'Existing batch' : 'New batch'}
                      </div>
                    </td>
                    <td className="p-2 align-top">
                      <Input
                        type="date"
                        value={row.expiryDate ?? ''}
                        onChange={(e) => updateRow(row.rowId, { expiryDate: e.target.value })}
                        className="h-7 text-xs"
                      />
                    </td>
                    <td className="p-2 align-top">
                      <Input
                        value={row.hsnCode ?? ''}
                        onChange={(e) => updateRow(row.rowId, { hsnCode: e.target.value })}
                        className="h-7 text-xs"
                        placeholder="HSN"
                      />
                    </td>
                    <td className="p-2 align-top space-y-1">
                      <Input
                        type="number"
                        value={row.quantity ?? ''}
                        onChange={(e) => updateRow(row.rowId, { quantity: Number(e.target.value) || 0 })}
                        className="h-7 text-xs"
                        placeholder="Qty"
                      />
                      <Input
                        value={row.freeQuantityRaw ?? ''}
                        onChange={(e) => updateRow(row.rowId, { freeQuantityRaw: e.target.value })}
                        placeholder="Free"
                        className="h-6 text-[11px]"
                      />
                    </td>
                    <td className="p-2 align-top space-y-1">
                      <Input
                        value={row.packSize ?? ''}
                        onChange={(e) => updateRow(row.rowId, { packSize: e.target.value })}
                        placeholder="Pack"
                        className="h-6 text-[11px]"
                      />
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-400">×</span>
                        <Input
                          type="number"
                          value={row.conversionFactor}
                          onChange={(e) =>
                            updateRow(row.rowId, {
                              conversionFactor: Math.max(0.01, Number(e.target.value) || 1),
                              unitConversionConfirmed: true,
                            })
                          }
                          className="h-6 w-14 text-[11px]"
                        />
                      </div>
                    </td>
                    <td className="p-2 align-top space-y-1">
                      <Input
                        type="number"
                        value={row.purchaseRate ?? ''}
                        onChange={(e) => updateRow(row.rowId, { purchaseRate: Number(e.target.value) || 0 })}
                        className="h-7 text-xs"
                        placeholder="N.Rate"
                        title="Net Rate (N.Rate)"
                      />
                      <div className="grid grid-cols-2 gap-1">
                        <Input
                          type="number"
                          value={row.rate ?? ''}
                          onChange={(e) => updateRow(row.rowId, { rate: Number(e.target.value) || 0 })}
                          className="h-6 text-[11px]"
                          placeholder="Rate"
                          title="Gross Rate"
                        />
                        <Input
                          type="number"
                          value={row.mrp ?? ''}
                          onChange={(e) => updateRow(row.rowId, { mrp: Number(e.target.value) || 0 })}
                          className="h-6 text-[11px]"
                          placeholder="MRP"
                          title="MRP"
                        />
                      </div>
                    </td>
                    <td className="p-2 align-top">
                      <Input
                        type="number"
                        value={row.discountPercentage ?? ''}
                        onChange={(e) => updateRow(row.rowId, { discountPercentage: Number(e.target.value) || 0 })}
                        className="h-7 text-xs"
                        placeholder="Dis %"
                      />
                    </td>
                    <td className="p-2 align-top space-y-1">
                      <Input
                        type="number"
                        value={row.gstPercentage ?? ''}
                        onChange={(e) => {
                          const gst = Number(e.target.value) || 0;
                          updateRow(row.rowId, {
                            gstPercentage: gst,
                            sgst: Number((gst / 2).toFixed(2)),
                            cgst: Number((gst / 2).toFixed(2)),
                          });
                        }}
                        className="h-7 text-xs"
                        placeholder="GST %"
                      />
                      <div className="text-[10px] text-slate-400">
                        S:{row.sgst ?? (row.gstPercentage != null ? row.gstPercentage / 2 : '—')} C:
                        {row.cgst ?? (row.gstPercentage != null ? row.gstPercentage / 2 : '—')}
                      </div>
                    </td>
                    <td className="p-2 align-top">
                      <Input
                        type="number"
                        value={row.lineTotal ?? ''}
                        onChange={(e) => updateRow(row.rowId, { lineTotal: Number(e.target.value) || 0 })}
                        className="h-7 text-xs font-semibold"
                        placeholder="Amount"
                      />
                    </td>
                    <td className="p-2 align-top space-y-1">
                      {row.warnings.length > 0 ? (
                        <div className="text-[10.5px] text-amber-700 leading-tight">
                          {row.warnings.slice(0, 2).join('; ')}
                        </div>
                      ) : (
                        <Badge tone="emerald">Valid</Badge>
                      )}
                      {record.files.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setActiveFileIdx(Math.max(0, Math.min(record.files.length - 1, (row.sourcePage || 1) - 1)))}
                          className="text-[10px] text-indigo-600 hover:underline block"
                        >
                          Page {row.sourcePage}
                        </button>
                      )}
                    </td>
                    <td className="p-2 align-top">
                      <Button
                        size="xs"
                        variant="ghost"
                        icon={Trash2}
                        onClick={() => setRows((prev) => prev.filter((r) => r.rowId !== row.rowId))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="secondary" icon={Save} loading={saving} onClick={handleSaveDraft}>
            Save as Draft
          </Button>
          <Button variant="secondary" icon={RefreshCw} loading={retrying} onClick={handleRetry}>
            Retry Extraction
          </Button>
          <Button variant="ghost" icon={XCircle} onClick={handleCancel}>
            Cancel Import
          </Button>
        </div>
        <Button icon={Sparkles} loading={confirming} onClick={handleConfirm}>
          Confirm and Add to Inventory ({rows.filter((r) => r.include).length} items)
        </Button>
      </div>
    </div>
  );
};
