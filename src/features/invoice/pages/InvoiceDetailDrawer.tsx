import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { FormField, Input, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Invoice } from '@/shared/types';
import * as invoiceApi from '../api/invoice.api';
import { invoiceToTemplateData } from '../lib/toTemplateData';
import { printInvoiceTemplate } from '../lib/printInvoice';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const InvoiceDetailDrawer: React.FC<{ invoice: Invoice; onClose: () => void }> = ({ invoice, onClose }) => {
  const [returning, setReturning] = useState(false);
  const [returnQty, setReturnQty] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const business = useSessionStore((s) => s.business);

  const { data: returns, refetch } = useQuery({
    queryKey: ['invoice-returns', invoice._id],
    queryFn: () => invoiceApi.listSalesReturnsForInvoice(invoice._id),
  });

  const handlePrint = () => {
    if (!business) return;
    printInvoiceTemplate(business.invoiceTemplateKey, invoiceToTemplateData(invoice, business));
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
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <StatusBadge status={invoice.status} />
            {invoice.isInterState && <Badge tone="purple">Inter-state</Badge>}
            {invoice.irn && <Badge tone="sky">E-Invoice IRN</Badge>}
          </div>
          <Button variant="secondary" size="sm" icon={Printer} onClick={handlePrint} disabled={!business}>
            Print Invoice
          </Button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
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
                    <td className="px-3 py-2.5 font-semibold text-slate-700">{it.medicineName}</td>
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

        {returns && returns.length > 0 && (
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Returns Recorded</h3>
            <div className="space-y-1.5">
              {returns.map((r) => (
                <div key={r._id} className="flex justify-between text-xs bg-white border border-slate-200 rounded-lg p-2.5">
                  <span className="text-slate-500">{new Date(r.createdAt).toLocaleDateString('en-IN')} · {r.reason}</span>
                  <span className="font-semibold text-slate-700">{currency(r.totalRefund)}</span>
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
    </Drawer>
  );
};

export default InvoiceDetailDrawer;
