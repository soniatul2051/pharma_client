import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Trash2, Plus, ShoppingCart, CheckCircle2, X } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { Role, PaymentMode, PAYMENT_MODE_LABELS, ScheduleType, type Medicine, type Customer, type Invoice } from '@/shared/types';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as customerApi from '@/features/customer/api/customer.api';
import * as invoiceApi from '@/features/invoice/api/invoice.api';
import type { InvoiceItemInput } from '@/features/invoice/api/invoice.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const NARCOTIC_SCHEDULES: string[] = [ScheduleType.H1, ScheduleType.X, ScheduleType.NARCOTIC];
const OVERRIDE_ROLES: string[] = [Role.OWNER, Role.SUPER_ADMIN, Role.ADMIN];

interface CartLine {
  key: string;
  medicine: Medicine;
  quantity: number;
  discountPct: number;
  previewRate: number;
  prescriptionNo: string;
  doctorName: string;
  buyerIdProof: string;
}

export const Billing: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const currentUser = useSessionStore((s) => s.currentUser);
  const canOverrideExpired = currentUser ? OVERRIDE_ROLES.includes(currentUser.role) : false;

  const [medSearch, setMedSearch] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [prescriptionRef, setPrescriptionRef] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [paymentSplits, setPaymentSplits] = useState<{ mode: PaymentMode; amount: number }[]>([
    { mode: PaymentMode.CASH, amount: 0 },
  ]);
  const [allowExpiredOverride, setAllowExpiredOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completedInvoice, setCompletedInvoice] = useState<Invoice | null>(null);

  const { data: medResults } = useQuery({
    queryKey: ['pos-medicine-search', medSearch],
    queryFn: () => medicineApi.listMedicines({ search: medSearch, limit: 8 }),
    enabled: medSearch.trim().length >= 2,
  });

  const { data: custResults } = useQuery({
    queryKey: ['pos-customer-search', customerSearch],
    queryFn: () => customerApi.listCustomers({ search: customerSearch, limit: 8 }),
    enabled: customerSearch.trim().length >= 2,
  });

  const addToCart = async (medicine: Medicine) => {
    let previewRate = 0;
    if (activeBranchId) {
      const batches = await medicineApi.listBatchesForMedicine(medicine._id, activeBranchId);
      const usable = batches.find((b) => b.quantity > 0 && !b.isTemperatureExcursion);
      previewRate = usable?.sellingPrice ?? 0;
    }
    setCart((prev) => [
      ...prev,
      {
        key: `${medicine._id}-${Date.now()}`,
        medicine,
        quantity: 1,
        discountPct: 0,
        previewRate,
        prescriptionNo: '',
        doctorName: '',
        buyerIdProof: '',
      },
    ]);
    setMedSearch('');
  };

  const updateLine = (key: string, patch: Partial<CartLine>) =>
    setCart((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const removeLine = (key: string) => setCart((prev) => prev.filter((l) => l.key !== key));

  const lineTaxable = (l: CartLine) => l.previewRate * l.quantity * (1 - l.discountPct / 100);
  const subtotal = cart.reduce((s, l) => s + l.previewRate * l.quantity, 0);
  const discountTotal = cart.reduce((s, l) => s + l.previewRate * l.quantity * (l.discountPct / 100), 0);
  const gstTotal = cart.reduce((s, l) => s + (lineTaxable(l) * l.medicine.gstPercent) / 100, 0);
  const previewGrandTotal = subtotal - discountTotal + gstTotal;
  const paidTotal = paymentSplits.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const needsPrescriptionRef = cart.some((l) => l.medicine.scheduleType !== ScheduleType.OTC);

  const addPaymentSplit = () => setPaymentSplits((prev) => [...prev, { mode: PaymentMode.CASH, amount: 0 }]);
  const removePaymentSplit = (idx: number) => setPaymentSplits((prev) => prev.filter((_, i) => i !== idx));
  const updatePaymentSplit = (idx: number, patch: Partial<{ mode: PaymentMode; amount: number }>) =>
    setPaymentSplits((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));

  const resetSale = () => {
    setCart([]);
    setCustomer(null);
    setCustomerSearch('');
    setPrescriptionRef('');
    setRedeemPoints(0);
    setPaymentSplits([{ mode: PaymentMode.CASH, amount: 0 }]);
    setAllowExpiredOverride(false);
    setOverrideReason('');
    setCompletedInvoice(null);
  };

  const handleCompleteSale = async () => {
    if (!activeBranchId) {
      setError('No active branch selected.');
      return;
    }
    if (cart.length === 0) {
      setError('Add at least one item to the cart.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const items: InvoiceItemInput[] = cart.map((l) => ({
        medicineId: l.medicine._id,
        quantity: l.quantity,
        discountPct: l.discountPct || undefined,
        prescriptionNo: l.prescriptionNo || undefined,
        doctorName: l.doctorName || undefined,
        buyerIdProof: l.buyerIdProof || undefined,
      }));

      const invoice = await invoiceApi.createInvoice({
        branchId: activeBranchId,
        customerId: customer?._id,
        items,
        paymentSplits: paymentSplits.filter((p) => p.amount > 0),
        prescriptionRef: prescriptionRef || undefined,
        allowExpiredOverride: allowExpiredOverride || undefined,
        overrideReason: overrideReason || undefined,
        redeemLoyaltyPoints: redeemPoints || undefined,
      });
      setCompletedInvoice(invoice);
      toast.success('Sale completed');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not complete the sale.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (completedInvoice) {
    return (
      <div className="max-w-lg mx-auto py-10">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="inline-flex h-14 w-14 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center border border-emerald-200 mx-auto">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Sale Complete</h2>
            <p className="text-sm text-slate-400 mt-1">Invoice {completedInvoice.invNo}</p>
          </div>
          <div className="text-3xl font-extrabold text-slate-800">{currency(completedInvoice.grandTotal)}</div>
          <div className="flex justify-center gap-2">
            <Badge tone={completedInvoice.status === 'paid' ? 'emerald' : 'amber'}>{completedInvoice.status}</Badge>
            {completedInvoice.dueAmount > 0 && <Badge tone="rose">Due {currency(completedInvoice.dueAmount)}</Badge>}
          </div>
          <Button onClick={resetSale} className="w-full">
            Start New Sale
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Billing (POS)" subtitle="Search medicines, build the cart, and take payment" />

      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <div className="relative">
            <div className="flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2.5 shadow-sm">
              <Search className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
              <input
                value={medSearch}
                onChange={(e) => setMedSearch(e.target.value)}
                placeholder="Search medicine by name, generic name, or barcode…"
                className="bg-transparent border-none outline-none text-sm w-full text-slate-700 placeholder-slate-400"
              />
            </div>
            {medResults && medResults.docs.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-72 overflow-y-auto">
                {medResults.docs.map((m) => (
                  <button
                    key={m._id}
                    onClick={() => addToCart(m)}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-800">{m.name}</div>
                      <div className="text-[11px] text-slate-400">{m.genericName || '—'} · {m.manufacturer || '—'}</div>
                    </div>
                    <Badge tone={m.scheduleType === 'OTC' ? 'slate' : 'amber'}>{m.scheduleType}</Badge>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Medicine', 'Qty', 'Disc %', 'Rate', 'Line Total', ''].map((h) => (
                      <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cart.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-400">
                        <ShoppingCart className="h-6 w-6 mx-auto mb-2 text-slate-300" />
                        Search and add medicines to start a sale.
                      </td>
                    </tr>
                  ) : (
                    cart.map((l) => (
                      <React.Fragment key={l.key}>
                        <tr className="hover:bg-slate-50/60">
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-slate-800">{l.medicine.name}</div>
                            <div className="text-[11px] text-slate-400">GST {l.medicine.gstPercent}% · {l.medicine.scheduleType}</div>
                          </td>
                          <td className="px-3 py-2.5 w-20">
                            <Input
                              type="number"
                              min={1}
                              value={l.quantity}
                              onChange={(e) => updateLine(l.key, { quantity: Math.max(1, Number(e.target.value)) })}
                              className="py-1! px-2! text-xs"
                            />
                          </td>
                          <td className="px-3 py-2.5 w-20">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              value={l.discountPct}
                              onChange={(e) => updateLine(l.key, { discountPct: Number(e.target.value) })}
                              className="py-1! px-2! text-xs"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{currency(l.previewRate)}</td>
                          <td className="px-3 py-2.5 font-semibold text-slate-700">{currency(lineTaxable(l) * (1 + l.medicine.gstPercent / 100))}</td>
                          <td className="px-3 py-2.5 text-right">
                            <button onClick={() => removeLine(l.key)} className="text-slate-400 hover:text-rose-600">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                        {NARCOTIC_SCHEDULES.includes(l.medicine.scheduleType) && (
                          <tr className="bg-amber-50/50">
                            <td colSpan={6} className="px-3 py-2.5">
                              <div className="text-[10.5px] font-bold text-amber-700 uppercase tracking-wider mb-1.5">
                                Narcotics register — required for {l.medicine.scheduleType}
                              </div>
                              <div className="grid grid-cols-3 gap-2">
                                <Input placeholder="Prescription No" value={l.prescriptionNo} onChange={(e) => updateLine(l.key, { prescriptionNo: e.target.value })} className="py-1.5! text-xs" />
                                <Input placeholder="Doctor Name" value={l.doctorName} onChange={(e) => updateLine(l.key, { doctorName: e.target.value })} className="py-1.5! text-xs" />
                                <Input placeholder="Buyer ID Proof" value={l.buyerIdProof} onChange={(e) => updateLine(l.key, { buyerIdProof: e.target.value })} className="py-1.5! text-xs" />
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {needsPrescriptionRef && (
            <FormField label="Prescription Reference" hint="Required since the cart has a non-OTC medicine">
              <Input value={prescriptionRef} onChange={(e) => setPrescriptionRef(e.target.value)} placeholder="RX-2026-00123" />
            </FormField>
          )}

          {canOverrideExpired && (
            <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                <input type="checkbox" checked={allowExpiredOverride} onChange={(e) => setAllowExpiredOverride(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
                Admin override: allow sale of expired stock
              </label>
              {allowExpiredOverride && (
                <Input value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} placeholder="Reason for override" className="text-xs" />
              )}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customer</h3>
            {customer ? (
              <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3">
                <div>
                  <div className="text-sm font-semibold text-slate-800">{customer.name}</div>
                  <div className="text-[11px] text-slate-400">{customer.phone} · {customer.customerId} · {customer.loyaltyPoints} pts</div>
                </div>
                <button onClick={() => setCustomer(null)} className="text-slate-400 hover:text-rose-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <Input value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} placeholder="Search by name or phone (optional)" />
                {custResults && custResults.docs.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                    {custResults.docs.map((c) => (
                      <button
                        key={c._id}
                        onClick={() => {
                          setCustomer(c);
                          setCustomerSearch('');
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0"
                      >
                        <div className="text-sm font-semibold text-slate-800">{c.name}</div>
                        <div className="text-[11px] text-slate-400">{c.phone}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {customer && customer.loyaltyPoints > 0 && (
              <FormField label="Redeem Loyalty Points" hint={`Available: ${customer.loyaltyPoints}`}>
                <Input type="number" min={0} max={customer.loyaltyPoints} value={redeemPoints} onChange={(e) => setRedeemPoints(Number(e.target.value))} />
              </FormField>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Bill Summary</h3>
            <div className="flex justify-between text-sm text-slate-600"><span>Subtotal</span><span>{currency(subtotal)}</span></div>
            <div className="flex justify-between text-sm text-slate-600"><span>Discount</span><span>−{currency(discountTotal)}</span></div>
            <div className="flex justify-between text-sm text-slate-600"><span>GST</span><span>{currency(gstTotal)}</span></div>
            <div className="flex justify-between text-base font-bold text-slate-800 pt-2 border-t border-slate-100">
              <span>Est. Grand Total</span><span>{currency(previewGrandTotal)}</span>
            </div>
            <p className="text-[10px] text-slate-400">Final totals (incl. loyalty discount) are computed by the server on submit.</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Payment</h3>
              <button onClick={addPaymentSplit} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                <Plus className="h-3 w-3" /> Split
              </button>
            </div>
            {paymentSplits.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <Select value={p.mode} onChange={(e) => updatePaymentSplit(i, { mode: e.target.value as PaymentMode })} className="py-1.5! text-xs flex-1">
                  {Object.values(PaymentMode).map((m) => (
                    <option key={m} value={m}>{PAYMENT_MODE_LABELS[m]}</option>
                  ))}
                </Select>
                <Input type="number" min={0} value={p.amount} onChange={(e) => updatePaymentSplit(i, { amount: Number(e.target.value) })} className="py-1.5! text-xs w-24" />
                {paymentSplits.length > 1 && (
                  <button onClick={() => removePaymentSplit(i)} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
            <div className="flex justify-between text-xs text-slate-500 pt-1">
              <span>Paid</span><span>{currency(paidTotal)}</span>
            </div>
            {paidTotal < previewGrandTotal && !customer && (
              <p className="text-[10.5px] text-rose-500">A customer must be selected to record a partial/unpaid due.</p>
            )}
          </div>

          <Button className="w-full" size="md" onClick={handleCompleteSale} loading={submitting} disabled={cart.length === 0}>
            Complete Sale
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Billing;
