import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, MessageSquarePlus, CheckCircle2, XCircle } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { FormField, Input, Textarea } from '@/shared/ui/Field';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refId, refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import { RfqStatus, type Rfq } from '@/shared/types';
import * as rfqApi from '../api/rfq.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const RFQDetailDrawer: React.FC<{ rfqId: string; onClose: () => void; onConverted?: () => void }> = ({ rfqId, onClose, onConverted }) => {
  const queryClient = useQueryClient();
  const [respondingSupplier, setRespondingSupplier] = useState<{ _id: string; name: string } | null>(null);
  const [converting, setConverting] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  const { data: rfq, refetch } = useQuery({
    queryKey: ['rfq', rfqId],
    queryFn: () => rfqApi.getRfq(rfqId),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['rfq', rfqId] });
    queryClient.invalidateQueries({ queryKey: ['rfqs'] });
    refetch();
  };

  const handleClose = async () => {
    setClosing(true);
    try {
      await rfqApi.closeRfq(rfqId);
      toast.success('RFQ closed');
      invalidate();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not close RFQ.'));
    } finally {
      setClosing(false);
    }
  };

  const handleConvert = async (supplierId: string) => {
    setConverting(supplierId);
    try {
      await rfqApi.convertRfqToPO(rfqId, supplierId);
      toast.success('Converted to purchase order');
      invalidate();
      onConverted?.();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not convert this quote to a purchase order.'));
    } finally {
      setConverting(null);
    }
  };

  if (!rfq) {
    return (
      <Drawer title="RFQ" onClose={onClose} widthClass="max-w-4xl">
        <div className="py-16 text-center text-sm text-slate-400">Loading…</div>
      </Drawer>
    );
  }

  // Lowest quoted rate per medicine, for highlighting the best offer in the comparison table.
  const lowestRateByMedicine = new Map<string, number>();
  for (const item of rfq.items) {
    const medId = refId(item.medicineId);
    let min: number | undefined;
    for (const resp of rfq.responses) {
      const quote = resp.items.find((i) => refId(i.medicineId) === medId);
      if (quote && (min === undefined || quote.rate < min)) min = quote.rate;
    }
    if (min !== undefined) lowestRateByMedicine.set(medId, min);
  }

  const canRespond = rfq.status === RfqStatus.SENT || rfq.status === RfqStatus.DRAFT;
  const canConvert = rfq.status === RfqStatus.SENT;
  const canClose = rfq.status === RfqStatus.SENT || rfq.status === RfqStatus.DRAFT;

  return (
    <>
      <Drawer
        title={rfq.rfqNumber ?? 'RFQ'}
        subtitle={`${rfq.items.length} item(s) requested from ${rfq.supplierIds.length} supplier(s)`}
        onClose={onClose}
        widthClass="max-w-4xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <StatusBadge status={rfq.status} />
            {canClose && (
              <Button variant="secondary" size="sm" icon={XCircle} onClick={handleClose} loading={closing}>Close RFQ</Button>
            )}
          </div>

          {rfq.status === RfqStatus.CONVERTED && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Converted — {refLabel(rfq.winningSupplierId as any, 'a supplier')} won this RFQ.
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Quote Comparison</h3>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider sticky left-0 bg-slate-50">Item</th>
                      {rfq.supplierIds.map((s) => {
                        const sid = refId(s);
                        const responded = rfq.responses.some((r) => refId(r.supplierId) === sid);
                        return (
                          <th key={sid} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider min-w-[140px]">
                            <div className="flex items-center gap-1.5">
                              {refLabel(s)}
                              {responded ? <Badge tone="emerald">Quoted</Badge> : <Badge tone="slate">Pending</Badge>}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rfq.items.map((item) => {
                      const medId = refId(item.medicineId);
                      const lowest = lowestRateByMedicine.get(medId);
                      return (
                        <tr key={medId}>
                          <td className="px-3 py-2.5 sticky left-0 bg-white">
                            <div className="font-semibold text-slate-700">{refLabel(item.medicineId)}</div>
                            <div className="text-[11px] text-slate-400">Qty needed: {item.quantity}</div>
                          </td>
                          {rfq.supplierIds.map((s) => {
                            const sid = refId(s);
                            const resp = rfq.responses.find((r) => refId(r.supplierId) === sid);
                            const quote = resp?.items.find((i) => refId(i.medicineId) === medId);
                            if (!quote) return <td key={sid} className="px-3 py-2.5 text-slate-400">—</td>;
                            const isBest = lowest !== undefined && quote.rate === lowest;
                            return (
                              <td key={sid} className="px-3 py-2.5">
                                <div className={`font-semibold ${isBest ? 'text-emerald-600' : 'text-slate-700'}`}>{currency(quote.rate)}</div>
                                <div className="text-[11px] text-slate-400">Avail: {quote.availableQuantity}</div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Suppliers</h3>
            <div className="space-y-2">
              {rfq.supplierIds.map((s) => {
                const sid = refId(s);
                const resp = rfq.responses.find((r) => refId(r.supplierId) === sid);
                const quotedAll = !!resp && rfq.items.every((i) => resp.items.some((q) => refId(q.medicineId) === refId(i.medicineId)));
                return (
                  <div key={sid} className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 rounded-xl p-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-800">{refLabel(s)}</div>
                      {resp && <div className="text-[11px] text-slate-400">Responded {new Date(resp.respondedAt).toLocaleDateString('en-IN')}{resp.notes ? ` — ${resp.notes}` : ''}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      {canRespond && (
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={MessageSquarePlus}
                          onClick={() => setRespondingSupplier({ _id: sid, name: refLabel(s) })}
                        >
                          {resp ? 'Edit Quote' : 'Record Quote'}
                        </Button>
                      )}
                      {canConvert && quotedAll && (
                        <Button size="sm" icon={Send} loading={converting === sid} onClick={() => handleConvert(sid)}>
                          Convert to PO
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {rfq.notes && (
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2">Notes</div>
              <p className="text-sm text-slate-600">{rfq.notes}</p>
            </div>
          )}
        </div>
      </Drawer>

      {respondingSupplier && (
        <RecordResponseModal
          rfq={rfq}
          supplier={respondingSupplier}
          onClose={() => setRespondingSupplier(null)}
          onSaved={() => { setRespondingSupplier(null); invalidate(); }}
        />
      )}
    </>
  );
};

const RecordResponseModal: React.FC<{
  rfq: Rfq;
  supplier: { _id: string; name: string };
  onClose: () => void;
  onSaved: () => void;
}> = ({ rfq, supplier, onClose, onSaved }) => {
  const existing = rfq.responses.find((r) => refId(r.supplierId) === supplier._id);
  const [rows, setRows] = useState(
    rfq.items.map((item) => {
      const medId = refId(item.medicineId);
      const existingQuote = existing?.items.find((i) => refId(i.medicineId) === medId);
      return {
        medicineId: medId,
        name: refLabel(item.medicineId),
        rate: existingQuote?.rate ?? 0,
        availableQuantity: existingQuote?.availableQuantity ?? item.quantity,
      };
    }),
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateRow = (medicineId: string, patch: Partial<{ rate: number; availableQuantity: number }>) =>
    setRows((prev) => prev.map((r) => (r.medicineId === medicineId ? { ...r, ...patch } : r)));

  const handleSubmit = async () => {
    setError('');
    setSaving(true);
    try {
      await rfqApi.submitRfqResponse(rfq._id, {
        supplierId: supplier._id,
        items: rows.map((r) => ({ medicineId: r.medicineId, rate: r.rate, availableQuantity: r.availableQuantity })),
        notes: notes || undefined,
      });
      toast.success('Quote recorded');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not record this quote.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Record Quote — ${supplier.name}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Save Quote</Button>
        </>
      }
    >
      <div className="space-y-3.5">
        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200">
                {['Item', 'Rate (₹)', 'Available Qty'].map((h) => (
                  <th key={h} className="text-left px-3 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((r) => (
                <tr key={r.medicineId}>
                  <td className="px-3 py-2 font-semibold text-slate-700">{r.name}</td>
                  <td className="px-3 py-2 w-24"><Input type="number" min={0} step={0.01} value={r.rate} onChange={(e) => updateRow(r.medicineId, { rate: Number(e.target.value) })} className="py-1! px-2! text-xs" /></td>
                  <td className="px-3 py-2 w-24"><Input type="number" min={0} value={r.availableQuantity} onChange={(e) => updateRow(r.medicineId, { availableQuantity: Number(e.target.value) })} className="py-1! px-2! text-xs" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <FormField label="Notes">
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional — payment terms, delivery timeline, etc." />
        </FormField>
      </div>
    </Modal>
  );
};

export default RFQDetailDrawer;
