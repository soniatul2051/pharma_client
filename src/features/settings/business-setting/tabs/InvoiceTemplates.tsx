import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { InvoiceTemplateKey } from '@/shared/types';
import * as businessApi from '@/features/business/api/business.api';
import { businessQueryOptions } from './BusinessInformation';
import { SAMPLE_INVOICE } from '../invoice-templates/sampleData';
import { TEMPLATES, TEMPLATE_ORDER, DEFAULT_TEMPLATE_KEY } from '../invoice-templates/registry';

// Cards render at ~330px wide (lg:grid-cols-3) — scale each template so its
// print width fills that consistently, whatever its native width is (A4
// portrait 794, A4 landscape 1123, or 80mm thermal 302).
const THUMBNAIL_TARGET_WIDTH = 330;

function Thumbnail({ templateKey }: { templateKey: InvoiceTemplateKey }) {
  const { Component, printWidth } = TEMPLATES[templateKey];
  const scale = THUMBNAIL_TARGET_WIDTH / printWidth;
  return (
    <div className="w-full h-36 overflow-hidden relative bg-slate-100 border-b border-slate-200 flex items-start justify-center">
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'top center', width: printWidth, pointerEvents: 'none' }}>
        <Component data={SAMPLE_INVOICE} />
      </div>
    </div>
  );
}

function PreviewModal({ templateKey, onClose, onUse }: { templateKey: InvoiceTemplateKey; onClose: () => void; onUse: (k: InvoiceTemplateKey) => void }) {
  const meta = TEMPLATES[templateKey];
  const TemplateComp = meta.Component;
  // Fit whatever the template's native width is (794 portrait, 1123 landscape,
  // 302/219 thermal) into the modal's ~780px content area — thermal widths
  // get a fixed 0.9 so a narrow receipt doesn't render tiny at scale 1.
  const scale = meta.category === 'pos' ? 0.9 : Math.min(1, 780 / meta.printWidth);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 overflow-y-auto py-6 flex items-start justify-center" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl overflow-hidden max-w-[880px] w-[95%]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
          <p className="font-bold text-slate-800">{meta.label}</p>
          <div className="flex gap-2">
            <button onClick={() => onUse(templateKey)} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold">
              <Check className="h-3.5 w-3.5" /> Use this format
            </button>
            <button onClick={onClose} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-500">Close</button>
          </div>
        </div>
        <div className="bg-slate-200 p-6 flex justify-center overflow-auto" style={{ maxHeight: '75vh' }}>
          <div style={{ transformOrigin: 'top center', transform: `scale(${scale})` }} className="shadow-xl shrink-0 bg-white">
            <TemplateComp data={SAMPLE_INVOICE} />
          </div>
        </div>
      </div>
    </div>
  );
}

export const InvoiceTemplates: React.FC = () => {
  const setBusiness = useSessionStore((s) => s.setBusiness);
  const queryClient = useQueryClient();
  const { data: business } = useQuery(businessQueryOptions);
  const [previewKey, setPreviewKey] = useState<InvoiceTemplateKey | null>(null);
  const [filter, setFilter] = useState<'all' | 'gst' | 'pos' | 'wholesale'>('all');

  const savedKey: InvoiceTemplateKey = business?.invoiceTemplateKey ?? DEFAULT_TEMPLATE_KEY;
  const filteredKeys = TEMPLATE_ORDER.filter((k) => filter === 'all' || TEMPLATES[k].category === filter);

  const saveMutation = useMutation({
    mutationFn: (key: InvoiceTemplateKey) => businessApi.updateBusiness(business!._id, { invoiceTemplateKey: key }),
    onSuccess: (updated) => {
      setBusiness(updated);
      queryClient.invalidateQueries({ queryKey: ['my-business'] });
      toast.success(`"${TEMPLATES[updated.invoiceTemplateKey ?? 'classic-corporate'].label}" set as your default invoice format.`);
      setPreviewKey(null);
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not save default template.')),
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Invoice Templates" subtitle="Choose the default print format for sale invoices" />

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'gst', 'wholesale', 'pos'] as const).map((f) => (
          <button
            key={f} onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${filter === f ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-500'}`}
          >
            {f === 'all' ? 'All Formats' : f === 'gst' ? 'GST Invoices' : f === 'wholesale' ? 'Wholesale / B2B' : 'POS / Receipts'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredKeys.map((key) => {
          const meta = TEMPLATES[key];
          const isDefault = key === savedKey;
          return (
            <div key={key} className={`relative rounded-2xl overflow-hidden bg-white ${isDefault ? 'border-2 border-indigo-600' : 'border border-slate-200'}`}>
              {isDefault && (
                <span className="absolute top-2.5 right-2.5 h-5 w-5 rounded-full bg-indigo-600 flex items-center justify-center z-10">
                  <Check className="h-3 w-3 text-white" />
                </span>
              )}
              <Thumbnail templateKey={key} />
              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{meta.label}</p>
                  {isDefault && <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 rounded px-1.5 py-0.5">DEFAULT</span>}
                  {meta.category === 'pos' && !isDefault && (
                    <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 rounded px-1.5 py-0.5">
                      {key === 'thermal-58mm' ? '58MM' : '80MM'}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{meta.description}</p>
                <button
                  onClick={() => setPreviewKey(key)}
                  className="mt-3 w-full h-8 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-1.5"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {previewKey && (
        <PreviewModal templateKey={previewKey} onClose={() => setPreviewKey(null)} onUse={(k) => saveMutation.mutate(k)} />
      )}
    </div>
  );
};

export default InvoiceTemplates;
