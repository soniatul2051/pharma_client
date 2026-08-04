import React, { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, FileCheck2, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { BusinessDocuments } from '@/shared/types';
import * as businessApi from '@/features/business/api/business.api';
import { businessQueryOptions } from './BusinessInformation';

type DocKey = 'drugLicenseCopy' | 'gstCertificate' | 'pharmacistRegistration' | 'shopLicense' | 'qrCode';

const DOC_CARDS: { key: DocKey; label: string; hint: string }[] = [
  { key: 'drugLicenseCopy', label: 'Drug License Copy', hint: 'Retail/wholesale drug license (Form 20/21)' },
  { key: 'gstCertificate', label: 'GST Certificate', hint: 'GST registration certificate' },
  { key: 'pharmacistRegistration', label: 'Pharmacist Registration', hint: 'Registered pharmacist’s certificate' },
  { key: 'shopLicense', label: 'Shop Establishment License', hint: 'Local shop & establishment license' },
  { key: 'qrCode', label: 'UPI QR Code', hint: 'Printed on invoices for quick customer payment' },
];

const urlField = (key: DocKey) => `${key}Url` as keyof BusinessDocuments;

const UploadCard: React.FC<{ label: string; hint: string; url?: string; upload: (file: File) => Promise<unknown>; accept?: string }> = ({
  label, hint, url, upload, accept = 'image/*,application/pdf',
}) => {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const uploadMutation = useMutation({
    mutationFn: upload,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-business'] });
      toast.success(`${label} uploaded.`);
    },
    onError: (err) => toast.error(apiErrorMessage(err, `Could not upload ${label}.`)),
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
    uploadMutation.mutate(file);
  };

  const isPdf = (url ?? '').toLowerCase().endsWith('.pdf');
  const displayUrl = preview ?? url;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
        <FileCheck2 className="h-4 w-4 text-indigo-500 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">{label}</p>
          <p className="text-[10.5px] text-slate-400 truncate">{hint}</p>
        </div>
      </div>
      <div className="p-4">
        {displayUrl ? (
          isPdf ? (
            <a href={displayUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-32 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-indigo-600">
              View uploaded PDF
            </a>
          ) : (
            <img src={displayUrl} alt={label} className="h-32 w-full object-contain rounded-lg bg-slate-50 border border-slate-200" />
          )
        ) : (
          <div className="h-32 rounded-lg border-2 border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
            Not uploaded yet
          </div>
        )}
        <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleFile} />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploadMutation.isPending}
          className="mt-3 w-full flex items-center justify-center gap-1.5 h-8 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          <Upload className="h-3.5 w-3.5" />
          {uploadMutation.isPending ? 'Uploading…' : url ? 'Replace' : 'Upload'}
        </button>
      </div>
    </div>
  );
};

export const Verification: React.FC = () => {
  const { data: business, isLoading } = useQuery(businessQueryOptions);

  if (isLoading && !business) return <div className="text-sm text-slate-400 py-10 text-center">Loading…</div>;
  if (!business) return null;

  return (
    <div className="space-y-5">
      <PageHeader title="Verification" subtitle="Upload pharmacy compliance documents for KYC/verification" />

      <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-50 border border-sky-100">
        <ShieldCheck className="h-4 w-4 text-sky-600 mt-0.5 shrink-0" />
        <p className="text-[11px] text-sky-700 leading-relaxed">
          Accepted formats: JPEG, PNG, WEBP, PDF (max 5MB). These documents are stored securely and used for regulatory verification only.
        </p>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Branding</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <UploadCard
            label="Company Logo"
            hint="Printed on invoice letterhead"
            url={business.logoUrl}
            accept="image/*"
            upload={(file) => businessApi.uploadBusinessLogo(business._id, file)}
          />
          <UploadCard
            label="Signature"
            hint="Stamped on invoices & reports"
            url={business.signatureUrl}
            accept="image/*"
            upload={(file) => businessApi.uploadBusinessSignature(business._id, file)}
          />
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Compliance Documents</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DOC_CARDS.map((card) => (
            <UploadCard
              key={card.key}
              label={card.label}
              hint={card.hint}
              url={business.documents?.[urlField(card.key)]}
              upload={(file) => businessApi.uploadBusinessDocument(business._id, card.key, file)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Verification;
