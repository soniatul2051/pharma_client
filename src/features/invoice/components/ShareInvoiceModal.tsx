import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MessageCircle,
  Copy,
  Download,
  Printer,
  Mail,
  RefreshCw,
  Trash2,
  Check,
  Shield,
} from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore, useIsFeatureEnabled } from '@/features/auth/store/sessionStore';
import type { Invoice, Customer } from '@/shared/types';
import * as invoiceApi from '../api/invoice.api';
import { invoiceToTemplateData } from '../lib/toTemplateData';
import { printInvoiceTemplate } from '../lib/printInvoice';
import {
  buildWhatsAppInvoiceMessage,
  formatInr,
  openWhatsAppShare,
} from '../lib/shareInvoice';

interface ShareInvoiceModalProps {
  invoice: Invoice;
  customer?: Pick<Customer, 'name' | 'phone' | 'email'> | null;
  onClose: () => void;
}

export const ShareInvoiceModal: React.FC<ShareInvoiceModalProps> = ({
  invoice,
  customer: customerProp,
  onClose,
}) => {
  const qc = useQueryClient();
  const business = useSessionStore((s) => s.business);
  const sharingEnabled = useIsFeatureEnabled('digital_invoice_sharing');

  const [shareData, setShareData] = useState<invoiceApi.InvoiceShareResult | null>(null);
  const [creating, setCreating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [requirePhoneLast4, setRequirePhoneLast4] = useState(false);

  const populatedCustomer =
    typeof invoice.customerId === 'object' && invoice.customerId ? invoice.customerId : null;
  const customer = customerProp ?? populatedCustomer;

  const { data: shares, refetch: refetchShares } = useQuery({
    queryKey: ['invoice-shares', invoice._id],
    queryFn: () => invoiceApi.listInvoiceShares(invoice._id),
    enabled: sharingEnabled,
  });

  const ensureShareLink = async (regenerate = false): Promise<invoiceApi.InvoiceShareResult | null> => {
    if (!sharingEnabled) {
      toast.error('Digital invoice sharing is disabled in Business Settings.');
      return null;
    }
    if (!regenerate && shareData) return shareData;
    if (creating) return null;
    setCreating(true);
    try {
      const res = await invoiceApi.createInvoiceShare(invoice._id, {
        regenerate,
        requirePhoneLast4,
      });
      setShareData(res);
      if (res.storageWarning) {
        toast.info(res.storageWarning);
      }
      void refetchShares();
      return res;
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate invoice share link.'));
      return null;
    } finally {
      setCreating(false);
    }
  };

  const handleWhatsApp = async () => {
    const share = await ensureShareLink();
    if (!share) return;
    try {
      // Always prefer persisted invoice amounts returned by backend
      const persistedInvoice = {
        invNo: share.invoice.invNo ?? invoice.invNo,
        createdAt: share.invoice.createdAt ?? invoice.createdAt,
        grandTotal: share.invoice.grandTotal ?? invoice.grandTotal,
        paidAmount: share.invoice.paidAmount ?? invoice.paidAmount,
        dueAmount: share.invoice.dueAmount ?? invoice.dueAmount,
        status: share.invoice.status ?? invoice.status,
      };
      const message = buildWhatsAppInvoiceMessage({
        invoice: persistedInvoice,
        customerName: customer?.name,
        pharmacyName: business?.businessName,
        shareUrl: share.shareUrl,
      });
      openWhatsAppShare({ phone: customer?.phone, message });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to prepare WhatsApp message.');
    }
  };

  const handleCopy = async () => {
    const share = await ensureShareLink();
    if (!share) return;
    try {
      await navigator.clipboard.writeText(share.shareUrl);
      setCopied(true);
      toast.success('Invoice link copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy link automatically.');
    }
  };

  const handleDownloadPdf = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const blob = await invoiceApi.downloadInternalInvoicePdf(invoice._id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Invoice-${invoice.invNo || invoice._id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not download invoice PDF.'));
    } finally {
      setDownloading(false);
    }
  };

  const handleEmail = async () => {
    const share = await ensureShareLink();
    if (!share) return;
    const message = buildWhatsAppInvoiceMessage({
      invoice: {
        invNo: share.invoice.invNo ?? invoice.invNo,
        createdAt: share.invoice.createdAt ?? invoice.createdAt,
        grandTotal: share.invoice.grandTotal ?? invoice.grandTotal,
        paidAmount: share.invoice.paidAmount ?? invoice.paidAmount,
        dueAmount: share.invoice.dueAmount ?? invoice.dueAmount,
        status: share.invoice.status ?? invoice.status,
      },
      customerName: customer?.name,
      pharmacyName: business?.businessName,
      shareUrl: share.shareUrl,
    });
    const subject = `Invoice ${invoice.invNo || ''} - ${business?.businessName || 'Pharmacy'}`;
    window.location.href = `mailto:${customer?.email ?? ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  };

  const handleRevoke = async (shareId: string) => {
    try {
      await invoiceApi.revokeInvoiceShare(invoice._id, shareId);
      if (shareData?.shareId === shareId) setShareData(null);
      toast.success('Share link revoked.');
      void qc.invalidateQueries({ queryKey: ['invoice-shares', invoice._id] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not revoke share link.'));
    }
  };

  return (
    <Modal title={`Share Invoice ${invoice.invNo || ''}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between text-xs">
          <div>
            <div className="font-semibold text-slate-800">{customer?.name || 'Walk-in Customer'}</div>
            <div className="text-slate-500">{customer?.phone || 'No phone on file'}</div>
          </div>
          <div className="text-right">
            <div className="font-bold text-slate-900">Total: {formatInr(invoice.grandTotal)}</div>
            <div className="text-emerald-700">Paid: {formatInr(invoice.paidAmount)}</div>
            {invoice.dueAmount > 0 && (
              <div className="text-rose-600 font-semibold">Due: {formatInr(invoice.dueAmount)}</div>
            )}
          </div>
        </div>

        {sharingEnabled ? (
          <>
            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={requirePhoneLast4}
                onChange={(e) => setRequirePhoneLast4(e.target.checked)}
              />
              <Shield className="h-3.5 w-3.5 text-indigo-600" />
              Require last 4 digits of customer phone to view link
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <Button
                size="sm"
                icon={MessageCircle}
                onClick={handleWhatsApp}
                loading={creating}
              >
                WhatsApp
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={copied ? Check : Copy}
                onClick={handleCopy}
                loading={creating}
              >
                {copied ? 'Copied' : 'Copy Link'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Mail}
                onClick={handleEmail}
                loading={creating}
              >
                Email
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={handleDownloadPdf}
                loading={downloading}
              >
                Download PDF
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Printer}
                disabled={!business}
                onClick={() =>
                  business && printInvoiceTemplate(business.invoiceTemplateKey, invoiceToTemplateData(invoice, business))
                }
              >
                Print
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={RefreshCw}
                onClick={() => ensureShareLink(true)}
                loading={creating}
              >
                Regenerate
              </Button>
            </div>

            {shareData && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 text-xs space-y-1">
                <div className="font-semibold text-indigo-900">Active Digital Invoice Link</div>
                <div className="break-all text-indigo-700 font-mono text-[11px]">{shareData.shareUrl}</div>
                <div className="text-[11px] text-slate-500">
                  Expires {new Date(shareData.expiresAt).toLocaleDateString('en-IN')} · v{shareData.version}
                </div>
              </div>
            )}

            {shares && shares.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Share History
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1.5">
                  {shares.map((s) => {
                    const active = !s.revokedAt && new Date(s.expiresAt) > new Date();
                    return (
                      <div
                        key={s._id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] text-slate-700">…{s.tokenPreview}</span>
                            <Badge tone={active ? 'emerald' : 'slate'}>
                              {s.revokedAt ? 'Revoked' : active ? 'Active' : 'Expired'}
                            </Badge>
                          </div>
                          <div className="text-[10.5px] text-slate-400">
                            Views: {s.accessCount} · Downloads: {s.downloadCount}
                          </div>
                        </div>
                        {active && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(s._id)}
                            className="text-rose-600 hover:text-rose-700 p-1"
                            title="Revoke link"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
              Digital Invoice Sharing is currently disabled in Business Settings. Internal PDF download and printing remain available.
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" icon={Download} onClick={handleDownloadPdf} loading={downloading}>
                Download PDF
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Printer}
                disabled={!business}
                onClick={() =>
                  business && printInvoiceTemplate(business.invoiceTemplateKey, invoiceToTemplateData(invoice, business))
                }
              >
                Print
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
