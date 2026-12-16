import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Printer, MessageCircle, Mail, Ban, CreditCard, FileCheck2, Smartphone, Share2, Truck, FileText } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { openBlobInNewTab } from '@/shared/ui/ExportMenu';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { FormField, Input, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore, useIsFeatureEnabled } from '@/features/auth/store/sessionStore';
import { PAYMENT_MODE_LABELS, type Invoice } from '@/shared/types';
import * as invoiceApi from '../api/invoice.api';
import * as notificationApi from '@/features/notifications/api/notification.api';
import { invoiceToTemplateData } from '../lib/toTemplateData';
import { printInvoiceTemplate } from '../lib/printInvoice';
import { CancelInvoiceModal } from '../components/CancelInvoiceModal';
import { CollectInvoicePaymentModal } from '../components/CollectInvoicePaymentModal';
import { ShareInvoiceModal } from '../components/ShareInvoiceModal';
import { buildWhatsAppInvoiceMessage, openWhatsAppShare } from '../lib/shareInvoice';
import { InvoiceQr } from '@/features/settings/business-setting/invoice-templates/InvoiceQr';
import { QRCodeSVG } from 'qrcode.react';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const InvoiceDetailDrawer: React.FC<{ invoice: Invoice; onClose: () => void; onChanged?: () => void }> = ({ invoice, onClose, onChanged }) => {
  const [returning, setReturning] = useState(false);
  const [returnQty, setReturnQty] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [generatingEInvoice, setGeneratingEInvoice] = useState(false);
  const [einvoiceResult, setEinvoiceResult] = useState<{ irn: string; qrCode: string } | null>(null);
  const [sendingReceipt, setSendingReceipt] = useState<'sms' | 'whatsapp' | 'email' | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [challanLoading, setChallanLoading] = useState(false);
  const [creditNoteLoading, setCreditNoteLoading] = useState<string | null>(null);

  const business = useSessionStore((s) => s.business);
  const sharingEnabled = useIsFeatureEnabled('digital_invoice_sharing');

  const { data: returns, refetch } = useQuery({
    queryKey: ['invoice-returns', invoice._id],
    queryFn: () => invoiceApi.listSalesReturnsForInvoice(invoice._id),
  });

  const handlePrint = () => {
    if (!business) return;
    printInvoiceTemplate(business.invoiceTemplateKey, invoiceToTemplateData(invoice, business));
  };

  const handleDeliveryChallan = async () => {
    setChallanLoading(true);
    try {
      const blob = await invoiceApi.downloadDeliveryChallan(invoice._id);
      openBlobInNewTab(blob);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate the delivery challan.'));
    } finally {
      setChallanLoading(false);
    }
  };

  const handleCreditNote = async (returnId: string) => {
    setCreditNoteLoading(returnId);
    try {
      const blob = await invoiceApi.downloadCreditNote(returnId);
      openBlobInNewTab(blob);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate the credit note.'));
    } finally {
      setCreditNoteLoading(null);
    }
  };

  const customer = typeof invoice.customerId === 'object' ? invoice.customerId : null;

  // FR-18.2: dispatch the receipt via the configured provider (SMS/WhatsApp/email).
  // Falls back to a client-side share sheet (deep link/mailto) when no provider
  // is configured yet, or when the send itself fails, so staff can still send it
  // manually — see notification.service.ts on the backend for provider status.
  const handleSendReceipt = async (channel: 'sms' | 'whatsapp' | 'email') => {
    setSendingReceipt(channel);
    try {
      const result = await notificationApi.sendReceipt(invoice._id, channel);
      if (result.status === 'sent') {
        toast.success(`Receipt sent via ${channel === 'sms' ? 'SMS' : channel === 'whatsapp' ? 'WhatsApp' : 'email'}.`);
      } else {
        toast.error(result.error || 'Provider not configured — opening a manual share option instead.');
        if (channel === 'whatsapp') openWhatsAppDeepLink();
        if (channel === 'email') openEmailDeepLink();
      }
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not send the receipt.'));
      if (channel === 'whatsapp') openWhatsAppDeepLink();
      if (channel === 'email') openEmailDeepLink();
    } finally {
      setSendingReceipt(null);
    }
  };

  const openWhatsAppDeepLink = async () => {
    try {
      const share = await invoiceApi.createInvoiceShare(invoice._id);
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
      openWhatsAppShare({ phone: customer?.phone, message });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not prepare WhatsApp invoice link.'));
    }
  };

  const openEmailDeepLink = () => {
    setShareModalOpen(true);
  };

  const handleGenerateEInvoice = async () => {
    setGeneratingEInvoice(true);
    try {
      const result = await invoiceApi.generateEInvoice(invoice._id);
      setEinvoiceResult(result);
      toast.success('E-invoice IRN generated');
      onChanged?.();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate e-invoice.'));
    } finally {
      setGeneratingEInvoice(false);
    }
  };

  const alreadyReturned = (batchId: string) =>
    (returns ?? []).reduce((sum, r) => sum + r.items.filter((i) => i.batchId === batchId).reduce((s, i) => s + i.quantity, 0), 0);

  const handleSubmitReturn = async () => {
    const items = Object.entries(returnQty)
      .filter(([, qty]) => qty > 0)
      .map(([batchId, quantity]) => ({ batchId, quantity }));
    if (items.length === 0) {
      setError('Enter a return quantity for at least one item.');
      return;
    }
    if (!reason.trim()) {
      setError('A reason is required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await invoiceApi.createSalesReturn(invoice._id, { items, reason });
      toast.success('Return recorded');
      setReturning(false);
      setReturnQty({});
      setReason('');
      refetch();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not record return.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={invoice.invNo ?? 'Invoice'}
      subtitle={new Date(invoice.createdAt).toLocaleString('en-IN')}
      onClose={onClose}
      widthClass="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <StatusBadge status={invoice.status} />
            {invoice.isInterState && <Badge tone="purple">Inter-state</Badge>}
            {(invoice.irn || einvoiceResult) && <Badge tone="sky">E-Invoice IRN</Badge>}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!invoice.irn && !einvoiceResult && invoice.status !== 'cancelled' && invoice.status !== 'draft' && (
              <Button
                variant="secondary"
                size="sm"
                icon={FileCheck2}
                loading={generatingEInvoice}
                onClick={handleGenerateEInvoice}
              >
                Generate E-Invoice
              </Button>
            )}
            {invoice.dueAmount > 0 && invoice.status !== 'cancelled' && (
              <Button variant="secondary" size="sm" icon={CreditCard} onClick={() => setCollecting(true)}>
                Collect Payment
              </Button>
            )}
            <Button variant="secondary" size="sm" icon={Smartphone} loading={sendingReceipt === 'sms'} disabled={!customer?.phone} onClick={() => handleSendReceipt('sms')}>SMS</Button>
            <Button variant="secondary" size="sm" icon={MessageCircle} loading={sendingReceipt === 'whatsapp'} onClick={() => void openWhatsAppDeepLink()}>WhatsApp</Button>
            {sharingEnabled && (
              <Button variant="secondary" size="sm" icon={Share2} onClick={() => setShareModalOpen(true)}>Share</Button>
            )}
            <Button variant="secondary" size="sm" icon={Mail} loading={sendingReceipt === 'email'} disabled={!customer?.email} onClick={() => handleSendReceipt('email')}>Email</Button>
            <Button variant="secondary" size="sm" icon={Printer} onClick={handlePrint} disabled={!business}>
              Print
            </Button>
            {invoice.status !== 'draft' && (
              <Button variant="secondary" size="sm" icon={Truck} loading={challanLoading} onClick={handleDeliveryChallan}>
                Challan
              </Button>
            )}
            {invoice.status !== 'cancelled' && invoice.status !== 'draft' && (
              <Button variant="danger" size="sm" icon={Ban} onClick={() => setCancelling(true)}>
                Cancel
              </Button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Medicine', 'Batch', 'Qty', 'Rate', 'GST', 'Line Total', returning ? 'Return Qty' : ''].map((h) => (
                  <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.items.map((it, i) => {
                const returned = alreadyReturned(it.batchId);
                const maxReturnable = it.quantity - returned;
                return (
                  <tr key={i}>
                    <td className="px-3 py-2.5 font-semibold text-slate-700">
                      {it.medicineName}
                      {it.schemeName && (
                        <div className="text-[10px] font-semibold text-emerald-600 mt-0.5">{it.schemeName}</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-500">{it.batchNo}</td>
                    <td className="px-3 py-2.5 text-slate-600">{it.quantity}{returned > 0 && <span className="text-[10px] text-rose-500 ml-1">(−{returned} returned)</span>}</td>
                    <td className="px-3 py-2.5 text-slate-600">{currency(it.rate)}</td>
                    <td className="px-3 py-2.5 text-slate-500">{it.gstPercent}%</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-700">{currency(it.lineTotal)}</td>
                    {returning && (
                      <td className="px-3 py-2.5 w-20">
                        <Input
                          type="number"
                          min={0}
                          max={maxReturnable}
                          disabled={maxReturnable <= 0}
                          value={returnQty[it.batchId] ?? 0}
                          onChange={(e) => setReturnQty((prev) => ({ ...prev, [it.batchId]: Math.min(maxReturnable, Number(e.target.value)) }))}
                          className="py-1! px-2! text-xs"
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{currency(invoice.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Discount</span><span>−{currency(invoice.discountAmount)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">CGST</span><span>{currency(invoice.cgstTotal)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">SGST</span><span>{currency(invoice.sgstTotal)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">IGST</span><span>{currency(invoice.igstTotal)}</span></div>
          {invoice.loyaltyDiscount > 0 && (
            <div className="flex justify-between"><span className="text-slate-500">Loyalty Discount</span><span>−{currency(invoice.loyaltyDiscount)}</span></div>
          )}
          <div className="flex justify-between font-bold text-slate-800 pt-1.5 border-t border-slate-200"><span>Grand Total</span><span>{currency(invoice.grandTotal)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Paid</span><span>{currency(invoice.paidAmount)}</span></div>
          {invoice.dueAmount > 0 && <div className="flex justify-between text-rose-600 font-semibold"><span>Due</span><span>{currency(invoice.dueAmount)}</span></div>}
        </div>

        {(invoice.irn || einvoiceResult) && (
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 flex items-center gap-3">
            {(einvoiceResult?.qrCode ?? invoice.qrCode) && (
              <QRCodeSVG value={einvoiceResult?.qrCode ?? invoice.qrCode ?? ''} size={64} level="M" />
            )}
            <div className="min-w-0 space-y-1 text-xs">
              <div className="font-bold text-sky-700 uppercase tracking-wider">E-Invoice IRN</div>
              <div className="font-mono text-sky-900 break-all">{einvoiceResult?.irn ?? invoice.irn}</div>
            </div>
          </div>
        )}

        {(invoice.paymentSplits.length > 0 || (invoice.dueAmount > 0 && business?.bankDetails?.upiId)) && (
          <div className="flex items-start justify-between gap-4 flex-wrap">
            {invoice.paymentSplits.length > 0 && (
              <div className="flex-1 min-w-[200px]">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Payment Details</h3>
                <div className="space-y-1.5">
                  {invoice.paymentSplits.map((p, i) => (
                    <div key={i} className="flex justify-between text-xs bg-white border border-slate-200 rounded-lg p-2.5">
                      <span className="text-slate-500 font-semibold">{PAYMENT_MODE_LABELS[p.mode]}</span>
                      <span className="font-semibold text-slate-700">{currency(p.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {invoice.dueAmount > 0 && business?.bankDetails?.upiId && (
              <div className="bg-white border border-slate-200 rounded-xl p-3">
                <InvoiceQr
                  upiId={business.bankDetails.upiId}
                  payeeName={business.businessName}
                  amount={invoice.dueAmount}
                  invNo={invoice.invNo ?? invoice._id}
                />
              </div>
            )}
          </div>
        )}

        {returns && returns.length > 0 && (
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Returns Recorded</h3>
            <div className="space-y-1.5">
              {returns.map((r) => (
                <div key={r._id} className="flex items-center justify-between gap-2 text-xs bg-white border border-slate-200 rounded-lg p-2.5">
                  <span className="text-slate-500">{new Date(r.createdAt).toLocaleDateString('en-IN')} · {r.reason}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-slate-700">{currency(r.totalRefund)}</span>
                    <Button variant="secondary" size="xs" icon={FileText} loading={creditNoteLoading === r._id} onClick={() => handleCreditNote(r._id)}>
                      Credit Note
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

        {returning && (
          <FormField label="Return Reason" required>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Customer changed mind, unopened strip" />
          </FormField>
        )}

        {invoice.status !== 'cancelled' && (
          <div className="flex justify-end gap-2">
            {returning ? (
              <>
                <Button variant="secondary" size="sm" onClick={() => setReturning(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSubmitReturn} loading={saving}>
                  Record Return
                </Button>
              </>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => setReturning(true)}>
                Process Return
              </Button>
            )}
          </div>
        )}
      </div>

      {cancelling && (
        <CancelInvoiceModal
          invoice={invoice}
          onClose={() => setCancelling(false)}
          onCancelled={() => { setCancelling(false); onChanged?.(); onClose(); }}
        />
      )}

      {collecting && (
        <CollectInvoicePaymentModal
          invoice={invoice}
          onClose={() => setCollecting(false)}
          onCollected={() => { setCollecting(false); onChanged?.(); onClose(); }}
        />
      )}

      {shareModalOpen && (
        <ShareInvoiceModal
          invoice={invoice}
          customer={customer}
          onClose={() => setShareModalOpen(false)}
        />
      )}
    </Drawer>
  );
};

export default InvoiceDetailDrawer;
