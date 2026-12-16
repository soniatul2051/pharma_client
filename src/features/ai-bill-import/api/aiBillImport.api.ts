import { apiClient } from '@/shared/lib/apiClient';

export type AiBillImportStatus =
  | 'uploaded'
  | 'queued'
  | 'extracting'
  | 'matching_medicines'
  | 'review_required'
  | 'ready_to_import'
  | 'importing'
  | 'completed'
  | 'partially_completed'
  | 'failed'
  | 'cancelled';

export type AiBillImportMode = 'supplier_purchase' | 'opening_stock';

export type MedicineMatchClassification =
  | 'exact_match'
  | 'possible_match'
  | 'new_medicine'
  | 'manual_review_required';

export interface AiBillImportCandidate {
  source: 'tenant' | 'global';
  id: string;
  name: string;
  genericName?: string;
  saltComposition?: string;
  manufacturer?: string;
  strength?: string;
  dosageForm?: string;
  packSize?: string;
  unit: string;
  hsnCode?: string;
  gstPercent?: number;
  unitConversions?: { unit: string; factorToBase: number }[];
  score: number;
}

export interface AiBillImportMedicineRow {
  rowId: string;
  medicineName: string;
  brandName: string | null;
  manufacturer: string | null;
  genericName: string | null;
  strength: string | null;
  dosageForm: string | null;
  packSize: string | null;
  hsnCode: string | null;
  batchNumber: string | null;
  manufacturingDate: string | null;
  expiryDate: string | null;
  expiryDateRaw: string | null;
  quantity: number | null;
  freeQuantity: number | null;
  freeQuantityRaw: string | null;
  rate: number | null;
  purchaseRate: number | null;
  mrp: number | null;
  discountPercentage: number | null;
  discountAmount: number | null;
  taxableAmount: number | null;
  gstPercentage: number | null;
  cgst: number | null;
  sgst: number | null;
  igst: number | null;
  lineTotal: number | null;
  sourcePage: number;
  confidence: number;
  requiresReview: boolean;
  isExpired: boolean;
  warnings: string[];
  matchClassification: MedicineMatchClassification;
  batchStatus: 'existing_batch' | 'new_batch';
  selectedMedicineId?: string | null;
  selectedMedicineName?: string | null;
  selectedMedicineUnit?: string | null;
  adoptGlobalMedicineId?: string | null;
  createNewMedicine: boolean;
  existingBatchId?: string | null;
  existingBatchQty?: number | null;
  candidates: AiBillImportCandidate[];
  purchaseUnit?: string | null;
  targetBaseUnit?: string | null;
  conversionFactor: number;
  convertedQuantity?: number | null;
  unitConversionRequired: boolean;
  unitConversionConfirmed: boolean;
  /** AI-06: a possible match must be confirmed by a person before import. */
  matchConfirmed?: boolean;
  include: boolean;
}

export interface AiBillImportFile {
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  storageProvider: 'legacy_s3';
  storageKey: string;
  pageCount: number;
  rotationDegrees: number;
  sortOrder: number;
  signedUrl?: string | null;
  fileIndex?: number;
}

export interface AiBillImportRecord {
  _id: string;
  businessId: string;
  branchId: string | { _id: string; name: string };
  uploadedBy: string | { _id: string; name: string; email?: string };
  approvedBy?: string | { _id: string; name: string; email?: string };
  status: AiBillImportStatus;
  progressPercent: number;
  progressMessage?: string;
  importMode: AiBillImportMode;
  files: AiBillImportFile[];
  supplier: {
    matchedSupplierId?: string | { _id: string; name: string; gstin?: string } | null;
    createNewSupplier?: boolean;
    name: string | null;
    address: string | null;
    gstin: string | null;
    drugLicenseNumber: string | null;
    contactNumber: string | null;
  };
  invoice: {
    invoiceNumber: string | null;
    invoiceDate: string | null;
    purchaseOrderReference: string | null;
    paymentTerms: string | null;
    dueDate: string | null;
    subtotal: number | null;
    totalDiscount: number | null;
    totalTaxableAmount: number | null;
    totalGst: number | null;
    roundOffAmount: number | null;
    grandTotal: number | null;
    paidAmount: number | null;
    outstandingAmount: number | null;
  };
  medicines: AiBillImportMedicineRow[];
  warnings: string[];
  duplicateWarning: {
    isDuplicate: boolean;
    reason?: string;
    matchedImportId?: string;
    matchedPoId?: string;
  };
  result?: {
    purchaseOrderId?: string | { _id: string; poNumber: string; status?: string };
    supplierId?: string;
    createdMedicinesCount: number;
    createdBatchesCount: number;
    updatedBatchesCount: number;
    totalQuantityAdded: number;
    totalPurchaseValue: number;
    errors?: { rowId: string; medicineName: string; message: string }[];
  };
  errorMessage?: string;
  retryCount: number;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
}

const AI_BILL_IMPORT_TIMEOUT_MS = 120_000;

export const uploadBillFiles = async (
  files: File[],
  params: {
    branchId: string;
    importMode: AiBillImportMode;
    pageMeta?: Array<{ rotationDegrees: number; sortOrder: number }>;
    onUploadProgress?: (pct: number) => void;
  },
): Promise<AiBillImportRecord> => {
  const form = new FormData();
  files.forEach((f) => form.append('files', f));
  form.append('branchId', params.branchId);
  form.append('importMode', params.importMode);
  if (params.pageMeta) {
    form.append('pageMeta', JSON.stringify(params.pageMeta));
  }
  const { data } = await apiClient.post('/ai-bill-import/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: AI_BILL_IMPORT_TIMEOUT_MS,
    onUploadProgress: (evt) => {
      if (evt.total && params.onUploadProgress) {
        params.onUploadProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    },
  });
  return data.data;
};

export const triggerExtraction = async (id: string, asyncMode = false): Promise<AiBillImportRecord> => {
  const { data } = await apiClient.post(
    `/ai-bill-import/${id}/extract`,
    { async: asyncMode },
    { timeout: AI_BILL_IMPORT_TIMEOUT_MS },
  );
  return data.data;
};

export const getImportStatus = async (id: string) => {
  const { data } = await apiClient.get(`/ai-bill-import/${id}/status`);
  return data.data as {
    status: AiBillImportStatus;
    progressPercent: number;
    progressMessage?: string;
    errorMessage?: string;
  };
};

export const getImportDetail = async (id: string): Promise<AiBillImportRecord> => {
  const { data } = await apiClient.get(`/ai-bill-import/${id}`);
  return data.data;
};

export const updateReview = async (
  id: string,
  payload: {
    importMode?: AiBillImportMode;
    branchId?: string;
    supplier?: Partial<AiBillImportRecord['supplier']>;
    invoice?: Partial<AiBillImportRecord['invoice']>;
    medicines?: AiBillImportMedicineRow[];
  },
): Promise<AiBillImportRecord> => {
  const { data } = await apiClient.patch(`/ai-bill-import/${id}/review`, payload);
  return data.data;
};

export const rematchMedicines = async (id: string): Promise<AiBillImportRecord> => {
  const { data } = await apiClient.post(`/ai-bill-import/${id}/match-medicines`, undefined, {
    timeout: AI_BILL_IMPORT_TIMEOUT_MS,
  });
  return data.data;
};

export const confirmImport = async (
  id: string,
  payload: {
    importMode: AiBillImportMode;
    branchId: string;
    supplierId?: string;
    createSupplierIfMissing?: boolean;
    allowDuplicateOverride?: boolean;
  },
  idempotencyKey: string,
): Promise<AiBillImportRecord> => {
  const { data } = await apiClient.post(`/ai-bill-import/${id}/confirm`, payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
    timeout: AI_BILL_IMPORT_TIMEOUT_MS,
  });
  return data.data;
};

export const retryImport = async (id: string): Promise<AiBillImportRecord> => {
  const { data } = await apiClient.post(`/ai-bill-import/${id}/retry`, undefined, {
    timeout: AI_BILL_IMPORT_TIMEOUT_MS,
  });
  return data.data;
};

export const cancelImport = async (id: string): Promise<AiBillImportRecord> => {
  const { data } = await apiClient.post(`/ai-bill-import/${id}/cancel`);
  return data.data;
};

export const listImportHistory = async (params?: {
  page?: number;
  limit?: number;
  branchId?: string;
  status?: string;
  importMode?: string;
  search?: string;
}) => {
  const { data } = await apiClient.get('/ai-bill-import/history', { params });
  return data.data as {
    docs: AiBillImportRecord[];
    total: number;
    currentPage: number;
    pageLimit: number;
    totalPages: number;
  };
};

export const downloadImportSummary = async (id: string): Promise<Blob> => {
  const { data } = await apiClient.get(`/ai-bill-import/${id}/summary`, { responseType: 'blob' });
  return data;
};
