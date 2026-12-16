import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { FormField, Input } from '@/shared/ui/Field';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refId, refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import type { PurchaseOrder } from '@/shared/types';
import * as purchaseOrderApi from '../api/purchaseOrder.api';
import type { GoodsReceivedInput } from '../api/purchaseOrder.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const PODetailDrawer: React.FC<{ po: PurchaseOrder; onClose: () => void }> = ({ po: poFromList, onClose }) => {
  const queryClient = useQueryClient();
  const [receivingItem, setReceivingItem] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<GoodsReceivedInput>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // The list row only has supplierId populated (listPurchaseOrders doesn't
  // populate items.medicineId) — fetch the full detail so item names resolve.
  const { data: po = poFromList } = useQuery({
    queryKey: ['purchase-order', poFromList._id],
    queryFn: () => purchaseOrderApi.getPurchaseOrder(poFromList._id),
    initialData: poFromList,
    // The list row's data (no items.medicineId populate) is stale the instant
    // it's used here — force an immediate refetch regardless of the app's
    // 30s global staleTime, or this drawer would show unresolved medicine ids
    // for up to 30s after opening.
    initialDataUpdatedAt: 0,
  });

  const { data: entries, refetch } = useQuery({
    queryKey: ['po-stock-entries', po._id],
    queryFn: () => purchaseOrderApi.listStockEntriesForPO(po._id),
  });

  const startReceiving = (medicineId: string) => {
    setReceivingItem(medicineId);
    setForm({
      purchaseOrderId: po._id,
      branchId: po.branchId,
      supplierId: refId(po.supplierId),
      medicineId,
      batchNo: '',
      expiryDate: '',
      quantity: 0,
      purchasePrice: 0,
      sellingPrice: 0,
      supplierInvoiceNo: '',
      supplierInvoiceDate: '',
      gstPercent: 0,
      isInterState: false,
      allowRateVarianceOverride: false,
    });
    setError('');
  };

  const handleReceive = async () => {
    if (!form.batchNo || !form.expiryDate || !form.quantity || !form.purchasePrice || !form.sellingPrice) {
      setError('All fields are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await purchaseOrderApi.goodsReceivedNote(form as GoodsReceivedInput);
      toast.success('Stock received');
      setReceivingItem(null);
      refetch();
      queryClient.invalidateQueries({ queryKey: ['purchase-order', po._id] });
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not record goods received.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer title={po.poNumber ?? 'Purchase Order'} subtitle={new Date(po.orderDate).toLocaleDateString('en-IN')} onClose={onClose} widthClass="max-w-2xl">
      <div className="space-y-5">
        <StatusBadge status={po.status} />

        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Medicine', 'Ordered', 'Received', 'Rate', ''].map((h) => (
                  <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {po.items.map((it, i) => (
                <tr key={i}>
                  <td className="px-3 py-2.5 font-semibold text-slate-700">{refLabel(it.medicineId)}</td>
                  <td className="px-3 py-2.5 text-slate-600">{it.quantity}</td>
                  <td className="px-3 py-2.5">
                    <Badge tone={it.receivedQuantity >= it.quantity ? 'emerald' : it.receivedQuantity > 0 ? 'amber' : 'slate'}>
                      {it.receivedQuantity} / {it.quantity}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{currency(it.rate)}</td>
                  <td className="px-3 py-2.5 text-right">
                    {it.receivedQuantity < it.quantity && (
                      <button onClick={() => startReceiving(refId(it.medicineId))} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                        Receive
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-3 py-2 bg-slate-50 flex justify-between text-sm font-bold text-slate-700">
            <span>Total</span><span>{currency(po.totalAmount)}</span>
          </div>
        </div>

        {receivingItem && (
          <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-amber-700 uppercase tracking-wider">Goods Received Note</h3>
            {error && <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Batch No" required>
                <Input value={form.batchNo} onChange={(e) => setForm((f) => ({ ...f, batchNo: e.target.value }))} />
              </FormField>
              <FormField label="Expiry Date" required>
                <Input type="date" value={form.expiryDate} onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))} />
              </FormField>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormField label="Quantity" required>
                <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))} />
              </FormField>
              <FormField label="Purchase Price" required>
                <Input type="number" min={0} value={form.purchasePrice} onChange={(e) => setForm((f) => ({ ...f, purchasePrice: Number(e.target.value) }))} />
              </FormField>
              <FormField label="Selling Price" required>
                <Input type="number" min={0} value={form.sellingPrice} onChange={(e) => setForm((f) => ({ ...f, sellingPrice: Number(e.target.value) }))} />
              </FormField>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormField label="Supplier Invoice No">
                <Input value={form.supplierInvoiceNo ?? ''} onChange={(e) => setForm((f) => ({ ...f, supplierInvoiceNo: e.target.value }))} placeholder="e.g. INV-001" />
              </FormField>
              <FormField label="Supplier Invoice Date">
                <Input type="date" value={form.supplierInvoiceDate ?? ''} onChange={(e) => setForm((f) => ({ ...f, supplierInvoiceDate: e.target.value }))} />
              </FormField>
              <FormField label="GST %">
                <Input type="number" min={0} max={28} value={form.gstPercent ?? 0} onChange={(e) => setForm((f) => ({ ...f, gstPercent: Number(e.target.value) }))} />
              </FormField>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isInterState)}
                onChange={(e) => setForm((f) => ({ ...f, isInterState: e.target.checked }))}
                className="rounded border-slate-300"
              />
              Inter-state purchase (IGST)
            </label>
            {(error.toLowerCase().includes('variance') || form.allowRateVarianceOverride) && (
              <label className="flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.allowRateVarianceOverride)}
                  onChange={(e) => setForm((f) => ({ ...f, allowRateVarianceOverride: e.target.checked }))}
                  className="rounded border-amber-400"
                />
                Override purchase-rate variance alert (&gt;10% from last rate)
              </label>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setReceivingItem(null)} disabled={saving}>Cancel</Button>
              <Button size="sm" onClick={handleReceive} loading={saving}>Confirm Received</Button>
            </div>
          </div>
        )}

        <div>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Stock Movement History</h3>
          {!entries || entries.length === 0 ? (
            <EmptyState icon={Package} title="No stock entries yet" message="Goods-received entries against this PO will show up here." />
          ) : (
            <div className="space-y-1.5">
              {entries.map((e) => (
                <div key={e._id} className="flex justify-between items-center text-xs bg-white border border-slate-200 rounded-lg p-2.5">
                  <div>
                    <span className="font-semibold text-slate-700">{e.batchNo}</span>
                    <span className="text-slate-400 ml-2">{new Date(e.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={e.type === 'purchase' ? 'emerald' : 'rose'}>{e.type.replace('_', ' ')}</Badge>
                    <span className="text-slate-600">{e.quantity} units</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
};

export default PODetailDrawer;
