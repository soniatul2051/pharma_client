import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueries, useQueryClient } from '@tanstack/react-query';
import { Search, Trash2, ShoppingCart, CheckCircle2, X, AlertTriangle, Users, Landmark, Share2, MessageCircle, Printer } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore, useIsFeatureEnabled } from '@/features/auth/store/sessionStore';
import { PaymentMode, PAYMENT_MODE_LABELS, type Medicine, type Customer, type Invoice } from '@/shared/types';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as customerApi from '@/features/customer/api/customer.api';
import * as invoiceApi from '@/features/invoice/api/invoice.api';
import type { InvoiceItemInput } from '@/features/invoice/api/invoice.api';
import * as salesmanApi from '@/features/salesman/api/salesman.api';
import * as schemeApi from '@/features/scheme/api/scheme.api';
import { invoiceToTemplateData } from '@/features/invoice/lib/toTemplateData';
import { printInvoiceTemplate } from '@/features/invoice/lib/printInvoice';
import { ShareInvoiceModal } from '@/features/invoice/components/ShareInvoiceModal';
import { buildWhatsAppInvoiceMessage, openWhatsAppShare } from '@/features/invoice/lib/shareInvoice';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const round2 = (n: number) => Math.round(n * 100) / 100;
const combineDiscountPct = (manualPct: number, schemePct: number) => round2(100 * (1 - (1 - manualPct / 100) * (1 - schemePct / 100)));

interface CartLine {
  key: string;
  medicine: Medicine;
  quantity: number;
  discountPct: number;
  previewRate: number;
  usesWholesalePrice: boolean;
}

export const WholesaleBilling: React.FC = () => {
  const navigate = useNavigate();
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const business = useSessionStore((s) => s.business);
  const sharingEnabled = useIsFeatureEnabled('digital_invoice_sharing');
  const queryClient = useQueryClient();
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [sharingWa, setSharingWa] = useState(false);

  const [medSearch, setMedSearch] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [salesmanId, setSalesmanId] = useState('');
  const [notes, setNotes] = useState('');
  const [roundOff, setRoundOff] = useState(0);
  const [paymentSplits, setPaymentSplits] = useState<{ mode: PaymentMode; amount: number }[]>([{ mode: PaymentMode.CREDIT, amount: 0 }]);
  const [paymentTouched, setPaymentTouched] = useState(false);
  const [allowCreditLimitOverride, setAllowCreditLimitOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completedInvoice, setCompletedInvoice] = useState<Invoice | null>(null);

  const { data: medResults } = useQuery({
    queryKey: ['wholesale-medicine-search', medSearch],
    queryFn: () => medicineApi.listMedicines({ search: medSearch, limit: 8 }),
    enabled: medSearch.trim().length >= 2,
  });

  const { data: custResults } = useQuery({
    queryKey: ['wholesale-customer-search', customerSearch],
    queryFn: () => customerApi.listCustomers({ search: customerSearch, limit: 8, isWholesale: true }),
    enabled: customerSearch.trim().length >= 2,
  });

  const { data: salesmen } = useQuery({ queryKey: ['salesmen'], queryFn: salesmanApi.listSalesmen });

  const schemePreviews = useQueries({
    queries: cart.map((l) => ({
      queryKey: ['wholesale-scheme-preview', l.medicine._id, l.quantity, l.medicine.category],
      queryFn: () => schemeApi.previewScheme(l.medicine._id, l.quantity, l.medicine.category),
      enabled: l.quantity >= 1,
      staleTime: 30_000,
    })),
  });
  const schemeByLineKey = new Map(cart.map((l, i) => [l.key, schemePreviews[i]?.data ?? null]));
  const effectiveDiscountPct = (l: CartLine) => {
    const scheme = schemeByLineKey.get(l.key);
    return scheme ? combineDiscountPct(l.discountPct, scheme.discountPct) : l.discountPct;
  };

  const priceLine = (medicine: Medicine, quantity: number) => {
    const usesWholesalePrice =
      medicine.wholesalePrice != null && medicine.wholesaleMinQty != null && quantity >= medicine.wholesaleMinQty;
    return { previewRate: usesWholesalePrice ? medicine.wholesalePrice! : 0, usesWholesalePrice };
  };

  const addToCart = async (medicine: Medicine) => {
    let batchRate = 0;
    if (activeBranchId) {
      const batches = await medicineApi.listBatchesForMedicine(medicine._id, activeBranchId);
      const usable = batches.find((b) => b.quantity > 0 && !b.isTemperatureExcursion);
      batchRate = usable?.sellingPrice ?? 0;
    }
    const { previewRate, usesWholesalePrice } = priceLine(medicine, 1);
    setCart((prev) => [
      ...prev,
      { key: `${medicine._id}-${Date.now()}`, medicine, quantity: 1, discountPct: 0, previewRate: usesWholesalePrice ? previewRate : batchRate, usesWholesalePrice },
    ]);
    setMedSearch('');
  };

  const updateLine = (key: string, patch: Partial<CartLine>) =>
    setCart((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        const merged = { ...l, ...patch };
        if (patch.quantity !== undefined) {
          const { usesWholesalePrice } = priceLine(l.medicine, patch.quantity);
          if (usesWholesalePrice !== l.usesWholesalePrice) {
            merged.usesWholesalePrice = usesWholesalePrice;
            merged.previewRate = usesWholesalePrice ? l.medicine.wholesalePrice! : merged.previewRate;
          }
        }
        return merged;
      }),
    );
  const removeLine = (key: string) => setCart((prev) => prev.filter((l) => l.key !== key));

  const lineTaxable = (l: CartLine) => l.previewRate * l.quantity * (1 - effectiveDiscountPct(l) / 100);
  const subtotal = cart.reduce((s, l) => s + l.previewRate * l.quantity, 0);
  const discountTotal = cart.reduce((s, l) => s + l.previewRate * l.quantity * (effectiveDiscountPct(l) / 100), 0);
  const gstTotal = cart.reduce((s, l) => s + (lineTaxable(l) * l.medicine.gstPercent) / 100, 0);
  const grandTotal = round2(subtotal - discountTotal + gstTotal + roundOff);
  const paidTotal = paymentSplits.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const balanceDue = Math.max(0, round2(grandTotal - paidTotal));
  const projectedOutstanding = customer ? round2(customer.outstandingDue + balanceDue) : 0;
  const overCreditLimit = !!(customer?.creditLimit != null && projectedOutstanding > customer.creditLimit);

  useEffect(() => {
    if (paymentTouched || paymentSplits.length !== 1) return;
    setPaymentSplits([{ mode: paymentSplits[0].mode, amount: grandTotal }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grandTotal, paymentTouched]);

  const updatePaymentSplit = (idx: number, patch: Partial<{ mode: PaymentMode; amount: number }>) => {
    if ('amount' in patch) setPaymentTouched(true);
    setPaymentSplits((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const resetSale = () => {
    setCart([]);
    setCustomer(null);
    setCustomerSearch('');
    setSalesmanId('');
    setNotes('');
    setRoundOff(0);
    setPaymentSplits([{ mode: PaymentMode.CREDIT, amount: 0 }]);
    setPaymentTouched(false);
    setAllowCreditLimitOverride(false);
    setOverrideReason('');
    setCompletedInvoice(null);
  };

  const handleCompleteSale = async () => {
    if (!activeBranchId) { setError('No active branch selected.'); return; }
    if (!customer) { setError('Select a wholesale customer.'); return; }
    if (cart.length === 0) { setError('Add at least one item.'); return; }
    if (overCreditLimit && !allowCreditLimitOverride) {
      setError(`This sale exceeds ${customer.name}'s credit limit of ${currency(customer.creditLimit!)}. An Admin override is required.`);
      return;
    }
    if (allowCreditLimitOverride && !overrideReason.trim()) {
      setError('A reason is required to override the credit limit.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const items: InvoiceItemInput[] = cart.map((l) => ({
        medicineId: l.medicine._id,
        quantity: l.quantity,
        discountPct: l.discountPct || undefined,
      }));
      const invoice = await invoiceApi.createInvoice({
        branchId: activeBranchId,
        customerId: customer._id,
        items,
        paymentSplits: paymentSplits.filter((p) => p.amount > 0),
        roundOff: roundOff || undefined,
        notes: notes || undefined,
        isWholesale: true,
        salesmanId: salesmanId || undefined,
        allowCreditLimitOverride: overCreditLimit ? allowCreditLimitOverride : undefined,
        creditLimitOverrideReason: overCreditLimit && allowCreditLimitOverride ? overrideReason : undefined,
      });
      setCompletedInvoice(invoice);
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('Wholesale sale completed');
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
            <h2 className="text-xl font-bold text-slate-800">Wholesale Sale Complete</h2>
            <p className="text-sm text-slate-400 mt-1">Invoice {completedInvoice.invNo}</p>
          </div>
          <div className="text-3xl font-extrabold text-slate-800">{currency(completedInvoice.grandTotal)}</div>
          {completedInvoice.commissionAmount ? (
            <Badge tone="sky">Commission {currency(completedInvoice.commissionAmount)}</Badge>
          ) : null}
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={MessageCircle}
              loading={sharingWa}
              onClick={async () => {
                if (sharingWa) return;
                setSharingWa(true);
                try {
                  let shareUrl: string | undefined;
                  let persisted = completedInvoice;
                  if (sharingEnabled) {
                    try {
                      const share = await invoiceApi.createInvoiceShare(completedInvoice._id);
                      shareUrl = share.shareUrl;
                      persisted = {
                        ...completedInvoice,
                        invNo: share.invoice.invNo ?? completedInvoice.invNo,
                        createdAt: share.invoice.createdAt ?? completedInvoice.createdAt,
                        grandTotal: share.invoice.grandTotal ?? completedInvoice.grandTotal,
                        paidAmount: share.invoice.paidAmount ?? completedInvoice.paidAmount,
                        dueAmount: share.invoice.dueAmount ?? completedInvoice.dueAmount,
                        status: share.invoice.status ?? completedInvoice.status,
                      };
                    } catch {
                      persisted = await invoiceApi.getInvoice(completedInvoice._id);
                    }
                  } else {
                    persisted = await invoiceApi.getInvoice(completedInvoice._id);
                  }
                  const message = buildWhatsAppInvoiceMessage({
                    invoice: persisted,
                    customerName: customer?.name,
                    pharmacyName: business?.businessName,
                    shareUrl,
                  });
                  openWhatsAppShare({ phone: customer?.phone, message });
                } catch (err) {
                  toast.error(apiErrorMessage(err, 'Could not prepare WhatsApp invoice link.'));
                } finally {
                  setSharingWa(false);
                }
              }}
            >
              WhatsApp
            </Button>
            {sharingEnabled && (
              <Button variant="secondary" size="sm" icon={Share2} onClick={() => setShareModalOpen(true)}>
                Share Invoice
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              icon={Printer}
              disabled={!business}
              onClick={() =>
                business && printInvoiceTemplate(business.invoiceTemplateKey, invoiceToTemplateData(completedInvoice, business))
              }
            >
              Print
            </Button>
          </div>
          <Button onClick={resetSale} className="w-full">Start New Sale</Button>
        </div>
        {shareModalOpen && (
          <ShareInvoiceModal
            invoice={completedInvoice}
            customer={customer}
            onClose={() => setShareModalOpen(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Wholesale Billing"
        subtitle="Distributor/B2B billing — bulk pricing, credit limit, and salesman commission"
        actions={
          <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center bg-slate-100 rounded-xl p-1 text-xs font-semibold h-9">
            <button
              type="button"
              onClick={() => navigate('/billing')}
              title="Switch to Customer Billing"
              className="flex items-center justify-center gap-1.5 px-3 h-7 rounded-lg text-slate-500 hover:text-slate-700"
            >
              <Users className="h-3.5 w-3.5 shrink-0" /> Customer
            </button>
            <button
              type="button"
              className="flex items-center justify-center gap-1.5 px-3 h-7 rounded-lg bg-white text-indigo-600 shadow-sm"
            >
              <Landmark className="h-3.5 w-3.5 shrink-0" /> Wholesaler
            </button>
          </div>
        }
      />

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
                      <div className="text-[11px] text-slate-400">
                        {m.genericName || '—'}
                        {m.wholesalePrice != null && ` · Wholesale ${currency(m.wholesalePrice)} @ ${m.wholesaleMinQty}+`}
                      </div>
                    </div>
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
                      <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cart.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-400">
                        <ShoppingCart className="h-6 w-6 mx-auto mb-2 text-slate-300" />
                        Search and add medicines to start a wholesale sale.
                      </td>
                    </tr>
                  ) : (
                    cart.map((l) => (
                      <tr key={l.key} className="hover:bg-slate-50/60">
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-800">{l.medicine.name}</div>
                          <div className="text-[11px] text-slate-400">GST {l.medicine.gstPercent}%</div>
                          {l.usesWholesalePrice && <div className="text-[10px] font-bold text-sky-600 mt-0.5">Wholesale price applied</div>}
                          {schemeByLineKey.get(l.key) && (
                            <div className="text-[10px] font-bold text-emerald-600 mt-0.5">{schemeByLineKey.get(l.key)!.schemeName} applied</div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 w-20">
                          <Input type="number" min={1} value={l.quantity} onChange={(e) => updateLine(l.key, { quantity: Math.max(1, Number(e.target.value)) })} className="py-1! px-2! text-xs" />
                        </td>
                        <td className="px-3 py-2.5 w-20">
                          <Input type="number" min={0} max={100} value={l.discountPct} onChange={(e) => updateLine(l.key, { discountPct: Number(e.target.value) })} className="py-1! px-2! text-xs" />
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{currency(l.previewRate)}</td>
                        <td className="px-3 py-2.5 font-semibold text-slate-700">{currency(lineTaxable(l) * (1 + l.medicine.gstPercent / 100))}</td>
                        <td className="px-3 py-2.5 text-right">
                          <button onClick={() => removeLine(l.key)} className="text-slate-400 hover:text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Wholesale Customer</h3>
            {customer ? (
              <div className="bg-slate-50 rounded-xl p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{customer.name}</div>
                    <div className="text-[11px] text-slate-400">{customer.phone} · Due {currency(customer.outstandingDue)}</div>
                  </div>
                  <button onClick={() => setCustomer(null)} className="text-slate-400 hover:text-rose-600">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {customer.creditLimit != null && (
                  <div className={`mt-2 text-[11px] font-semibold ${overCreditLimit ? 'text-rose-600' : 'text-slate-500'}`}>
                    Credit limit {currency(customer.creditLimit)} · Projected due {currency(projectedOutstanding)}
                  </div>
                )}
              </div>
            ) : (
              <div className="relative">
                <Input value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} placeholder="Search wholesale customer…" />
                {custResults && custResults.docs.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                    {custResults.docs.map((c) => (
                      <button key={c._id} onClick={() => { setCustomer(c); setCustomerSearch(''); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                        <div className="text-sm font-semibold text-slate-800">{c.name}</div>
                        <div className="text-[11px] text-slate-400">{c.phone}</div>
                      </button>
                    ))}
                  </div>
                )}
                {custResults && custResults.docs.length === 0 && customerSearch.trim().length >= 2 && (
                  <p className="text-[10.5px] text-slate-400 mt-1.5">No wholesale customer found — mark a customer "Wholesale" in Customers to bill them here.</p>
                )}
              </div>
            )}

            {overCreditLimit && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> Over credit limit
                </div>
                <label className="flex items-center gap-2 text-[11px] font-semibold text-rose-700 cursor-pointer">
                  <input type="checkbox" checked={allowCreditLimitOverride} onChange={(e) => setAllowCreditLimitOverride(e.target.checked)} className="h-3.5 w-3.5" />
                  Admin override
                </label>
                {allowCreditLimitOverride && (
                  <Input value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} placeholder="Reason for override" className="text-xs" />
                )}
              </div>
            )}

            <FormField label="Salesman" hint="Optional — credits commission on this invoice">
              <Select value={salesmanId} onChange={(e) => setSalesmanId(e.target.value)}>
                <option value="">— None —</option>
                {salesmen?.filter((s) => s.isActive).map((s) => (
                  <option key={s._id} value={s._id}>{typeof s.userId === 'object' ? s.userId.name : s.userId} ({s.commissionRulePct}%)</option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Bill Summary</h3>
            <div className="flex justify-between text-sm text-slate-600"><span>Subtotal</span><span>{currency(subtotal)}</span></div>
            <div className="flex justify-between text-sm text-slate-600"><span>Discount</span><span>−{currency(discountTotal)}</span></div>
            <div className="flex justify-between text-sm text-slate-600"><span>GST</span><span>{currency(gstTotal)}</span></div>
            <div className="flex items-center justify-between text-sm text-slate-600 gap-2">
              <span className="whitespace-nowrap">Round Off</span>
              <div className="w-20 shrink-0">
                <Input type="number" step={0.01} value={roundOff} onChange={(e) => setRoundOff(Number(e.target.value))} className="py-1! px-2! text-xs text-right" />
              </div>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-800 pt-2 border-t border-slate-100">
              <span>Grand Total</span><span>{currency(grandTotal)}</span>
            </div>
            <FormField label="Order Notes" hint="Optional">
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="text-xs" />
            </FormField>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Payment</h3>
            {paymentSplits.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <Select value={p.mode} onChange={(e) => updatePaymentSplit(i, { mode: e.target.value as PaymentMode })} className="py-1.5! text-xs flex-1">
                  {Object.values(PaymentMode).map((m) => <option key={m} value={m}>{PAYMENT_MODE_LABELS[m]}</option>)}
                </Select>
                <div className="relative flex-1">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold pointer-events-none">₹</span>
                  <Input type="number" min={0} value={p.amount} onChange={(e) => updatePaymentSplit(i, { amount: Number(e.target.value) })} className="py-1.5! pl-5! text-xs w-full" />
                </div>
              </div>
            ))}
            <div className="pt-2 border-t border-slate-100 flex justify-between text-xs">
              <span className="text-slate-500">Balance Due</span>
              <span className="font-bold text-amber-600">{currency(balanceDue)}</span>
            </div>
          </div>

          <Button className="w-full" size="md" onClick={handleCompleteSale} loading={submitting} disabled={cart.length === 0}>
            Complete Wholesale Sale
          </Button>
        </div>
      </div>
    </div>
  );
};

export default WholesaleBilling;
