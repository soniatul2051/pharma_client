import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Sparkles, History, CheckCircle2, ArrowRight, Loader2, Upload } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Select } from '@/shared/ui/Field';
import { Badge } from '@/shared/ui/Badge';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { getSocket } from '@/shared/lib/socket';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import * as branchApi from '@/features/branch/api/branch.api';
import * as aiBillImportApi from '../api/aiBillImport.api';
import type { AiBillImportMode, AiBillImportRecord } from '../api/aiBillImport.api';
import { BillUploadDropzone, type StagedBillPage } from '../components/BillUploadDropzone';
import { ExtractionReviewWorkspace } from '../components/ExtractionReviewWorkspace';

export const AiBillImportPage: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const importIdParam = searchParams.get('importId');

  const [pages, setPages] = useState<StagedBillPage[]>([]);
  const [branchId, setBranchId] = useState<string>(activeBranchId ?? '');
  const [importMode, setImportMode] = useState<AiBillImportMode>('supplier_purchase');
  const [uploadPct, setUploadPct] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [activeRecord, setActiveRecord] = useState<AiBillImportRecord | null>(null);

  const { data: branches } = useQuery({
    queryKey: ['branches'],
    queryFn: branchApi.listBranches,
  });

  useEffect(() => {
    if (!branchId && branches && branches.length > 0) {
      setBranchId(activeBranchId || branches[0]._id);
    }
  }, [activeBranchId, branchId, branches]);

  useEffect(() => {
    if (!importIdParam) return;
    if (activeRecord?._id === importIdParam) return;
    aiBillImportApi
      .getImportDetail(importIdParam)
      .then((rec) => setActiveRecord(rec))
      .catch((err) => toast.error(apiErrorMessage(err, 'Could not load bill import')));
  }, [importIdParam, activeRecord?._id]);

  useEffect(() => {
    if (!activeRecord) return;
    const socket = getSocket();
    if (!socket) return;
    const handler = (payload: { importId?: string; status?: string; progressPercent?: number; progressMessage?: string }) => {
      if (payload.importId === activeRecord._id) {
        setActiveRecord((prev) =>
          prev
            ? {
                ...prev,
                status: (payload.status as AiBillImportRecord['status']) ?? prev.status,
                progressPercent: payload.progressPercent ?? prev.progressPercent,
                progressMessage: payload.progressMessage ?? prev.progressMessage,
              }
            : prev,
        );
      }
    };
    socket.on('ai-bill-import:progress', handler);
    return () => {
      socket.off('ai-bill-import:progress', handler);
    };
  }, [activeRecord?._id]);

  const handleUploadAndExtract = async () => {
    if (pages.length === 0) {
      toast.error('Please add at least one bill image or PDF.');
      return;
    }
    if (!branchId) {
      toast.error('Please select a branch.');
      return;
    }

    setUploading(true);
    setUploadPct(0);
    try {
      const uploaded = await aiBillImportApi.uploadBillFiles(
        pages.map((p) => p.file),
        {
          branchId,
          importMode,
          pageMeta: pages.map((p, idx) => ({ rotationDegrees: p.rotationDegrees, sortOrder: idx })),
          onUploadProgress: setUploadPct,
        },
      );
      setActiveRecord(uploaded);
      setSearchParams({ importId: uploaded._id });
      setUploading(false);

      setExtracting(true);
      const extracted = await aiBillImportApi.triggerExtraction(uploaded._id, false);
      setActiveRecord(extracted);
      toast.success(`Extracted ${extracted.medicines.length} medicine row(s) — please review before confirming.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to upload or extract invoice'));
    } finally {
      setUploading(false);
      setExtracting(false);
    }
  };

  const resetWizard = () => {
    pages.forEach((p) => p.previewUrl && URL.revokeObjectURL(p.previewUrl));
    setPages([]);
    setActiveRecord(null);
    setSearchParams({});
  };

  return (
    <Drawer
      title="AI Bill Import"
      subtitle="Scan a supplier bill with AI, review the rows, and commit stock."
      onClose={() => navigate(-1)}
      widthClass="max-w-7xl"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-end gap-2">
          {activeRecord && (
            <Button variant="secondary" icon={Upload} onClick={resetWizard}>
              New Import
            </Button>
          )}
          <Link to="/ai-bill-import/history">
            <Button variant="secondary" icon={History}>
              Import History
            </Button>
          </Link>
        </div>

      {!activeRecord && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Target Branch">
              <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                {(branches ?? []).map((b) => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Import Mode">
              <Select value={importMode} onChange={(e) => setImportMode(e.target.value as AiBillImportMode)}>
                <option value="supplier_purchase">Supplier Purchase Invoice (GRN + Supplier Payable + GST)</option>
                <option value="opening_stock">Existing Stock / Opening Inventory (No Supplier Liability)</option>
              </Select>
            </FormField>
          </div>

          <BillUploadDropzone pages={pages} onChange={setPages} disabled={uploading || extracting} />

          {(uploading || extracting) && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600 shrink-0" />
              <div className="flex-1">
                <div className="text-xs font-bold text-indigo-900">
                  {uploading ? `Preparing invoice (${uploadPct}%)…` : 'AI extracting medicine rows and matching catalog…'}
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-indigo-200 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 transition-all"
                    style={{ width: `${uploading ? uploadPct : 75}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              icon={Sparkles}
              disabled={pages.length === 0 || uploading || extracting}
              loading={uploading || extracting}
              onClick={handleUploadAndExtract}
            >
              Upload & Extract with AI
            </Button>
          </div>
        </div>
      )}

      {activeRecord &&
        (activeRecord.status === 'uploaded' ||
          activeRecord.status === 'queued' ||
          activeRecord.status === 'extracting' ||
          activeRecord.status === 'matching_medicines') && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-8 text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mx-auto" />
          <div className="text-sm font-bold text-slate-800">{activeRecord.progressMessage || 'Processing invoice…'}</div>
          <div className="max-w-md mx-auto h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-indigo-600 transition-all" style={{ width: `${activeRecord.progressPercent}%` }} />
          </div>
        </div>
      )}

      {activeRecord && (activeRecord.status === 'review_required' || activeRecord.status === 'ready_to_import' || activeRecord.status === 'failed') && (
        <ExtractionReviewWorkspace
          key={`${activeRecord._id}:${activeRecord.updatedAt ?? ''}`}
          record={activeRecord}
          localPreviewUrls={pages.map((p) => p.previewUrl || '')}
          onUpdated={(updated) => setActiveRecord(updated)}
          onCancelled={resetWizard}
        />
      )}

      {activeRecord && (activeRecord.status === 'completed' || activeRecord.status === 'partially_completed') && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">Import Completed</h2>
                <Badge tone={activeRecord.status === 'completed' ? 'emerald' : 'amber'}>
                  {activeRecord.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Mode: {activeRecord.importMode === 'supplier_purchase' ? 'Supplier Purchase Invoice' : 'Opening Inventory'}
              </p>
            </div>
          </div>

          {activeRecord.result && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                ['Medicines Created', activeRecord.result.createdMedicinesCount],
                ['Batches Created', activeRecord.result.createdBatchesCount],
                ['Batches Updated', activeRecord.result.updatedBatchesCount],
                ['Total Qty Added', activeRecord.result.totalQuantityAdded],
                ['Purchase Value', `₹${activeRecord.result.totalPurchaseValue.toLocaleString('en-IN')}`],
              ].map(([k, v]) => (
                <div key={String(k)} className="rounded-xl border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-400 font-semibold">{k}</div>
                  <div className="text-base font-bold text-slate-800">{v}</div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            <Button icon={Upload} onClick={resetWizard}>
              Import Another Bill
            </Button>
            <Link to="/ai-bill-import/history">
              <Button variant="secondary" icon={ArrowRight}>
                View Import History
              </Button>
            </Link>
          </div>
        </div>
      )}
      </div>
    </Drawer>
  );
};
