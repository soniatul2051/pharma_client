import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueries, useQueryClient } from '@tanstack/react-query';
import {
  Search, Trash2, Plus, ShoppingCart, CheckCircle2, X, LayoutGrid, List,
  Clock, PauseCircle, Printer, MessageCircle, Mail, UserPlus, Users, Landmark,
  LogIn, LogOut, Fingerprint, Share2,
} from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Drawer } from '@/shared/ui/Drawer';
import { EmptyState } from '@/shared/ui/EmptyState';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore, isModuleEnabled, useIsFeatureEnabled } from '@/features/auth/store/sessionStore';
import { Role, PaymentMode, PAYMENT_MODE_LABELS, ScheduleType, OptionalModule, type Medicine, type Customer, type Invoice } from '@/shared/types';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as customerApi from '@/features/customer/api/customer.api';
import * as invoiceApi from '@/features/invoice/api/invoice.api';
import type { InvoiceItemInput } from '@/features/invoice/api/invoice.api';
import * as schemeApi from '@/features/scheme/api/scheme.api';
import * as doctorApi from '@/features/doctor/api/doctor.api';
import * as hrApi from '@/features/hr/api/hr.api';
import { enqueueOfflineInvoice, generateIdempotencyKey } from '@/shared/lib/offlineQueue';
import { invoiceToTemplateData } from '@/features/invoice/lib/toTemplateData';
import { printInvoiceTemplate } from '@/features/invoice/lib/printInvoice';
import { ShareInvoiceModal } from '@/features/invoice/components/ShareInvoiceModal';
import { buildWhatsAppInvoiceMessage, openWhatsAppShare } from '@/features/invoice/lib/shareInvoice';
import { computeBillingPreview, pickFefoPreviewBatch, round2 } from '@/features/invoice/lib/billingMath';
import { refId } from '@/shared/lib/refs';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
// Mirrors scheme.service.ts combineDiscountPct — a manual line discount and a
// scheme discount stack multiplicatively, not additively, so the POS preview
// never disagrees with what the server actually bills.
const combineDiscountPct = (manualPct: number, schemePct: number) => round2(100 * (1 - (1 - manualPct / 100) * (1 - schemePct / 100)));
const NARCOTIC_SCHEDULES: string[] = [ScheduleType.H1, ScheduleType.X, ScheduleType.NARCOTIC];
const OVERRIDE_ROLES: string[] = [Role.OWNER, Role.SUPER_ADMIN, Role.ADMIN];

interface CartLine {
  key: string;
  medicine: Medicine;
  quantity: number;
  unit: string;
  unitFactor: number;
  discountPct: number;
  previewRate: number;
  prescriptionNo: string;
  doctorName: string;
  buyerIdProof: string;
}

export const Billing: React.FC = () => {
  const navigate = useNavigate();
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const currentUser = useSessionStore((s) => s.currentUser);
  const business = useSessionStore((s) => s.business);
  const canOverrideExpired = currentUser ? OVERRIDE_ROLES.includes(currentUser.role) : false;
  const wholesaleEnabled = isModuleEnabled(OptionalModule.WHOLESALE);
  const sharingEnabled = useIsFeatureEnabled('digital_invoice_sharing');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [sharingWa, setSharingWa] = useState(false);
  const queryClient = useQueryClient();

  const [medSearch, setMedSearch] = useState('');
  const [browseMode, setBrowseMode] = useState(false);
  const [browsePage, setBrowsePage] = useState(1);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showNewCustomerForm, setShowNewCustomerForm] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [creatingCustomer, setCreatingCustomer] = useState(false);
  const [prescriptionRef, setPrescriptionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [roundOff, setRoundOff] = useState(0);
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [paymentSplits, setPaymentSplits] = useState<{ mode: PaymentMode; amount: number }[]>([
    { mode: PaymentMode.CASH, amount: 0 },
  ]);
  const [paymentTouched, setPaymentTouched] = useState(false);
  const [allowExpiredOverride, setAllowExpiredOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [holding, setHolding] = useState(false);
  const [resumingDraftId, setResumingDraftId] = useState<string | null>(null);
  const [heldBillsOpen, setHeldBillsOpen] = useState(false);
  const [error, setError] = useState('');
  const [completedInvoice, setCompletedInvoice] = useState<Invoice | null>(null);
  const [offlineQueuedAt, setOfflineQueuedAt] = useState<string | null>(null);

  const { data: medResults } = useQuery({
    queryKey: ['pos-medicine-search', medSearch],
    queryFn: () => medicineApi.listMedicines({ search: medSearch, limit: 8 }),
    enabled: !browseMode && medSearch.trim().length >= 2,
  });

  const { data: browseResults, isFetching: browseLoading } = useQuery({
    queryKey: ['pos-medicine-browse', browsePage],
    queryFn: () => medicineApi.listMedicines({ page: browsePage, limit: 12 }),
    enabled: browseMode,
  });

  const { data: custResults } = useQuery({
    queryKey: ['pos-customer-search', customerSearch],
    queryFn: () => customerApi.listCustomers({ search: customerSearch, limit: 8 }),
    enabled: customerSearch.trim().length >= 2,
  });

  const { data: heldBills, isLoading: heldBillsLoading } = useQuery({
    queryKey: ['pos-held-bills', activeBranchId],
    queryFn: () => invoiceApi.listInvoices({ branchId: activeBranchId, status: 'draft', limit: 50 }),
    enabled: heldBillsOpen && !!activeBranchId,
  });

  // Live scheme preview per cart line — without this, a buy-X-get-Y/slab scheme
  // only shows up after the sale is submitted, so the cashier would quote/collect
  // the wrong cash amount from the customer at the counter.
  const schemePreviews = useQueries({
    queries: cart.map((l) => ({
      queryKey: ['pos-scheme-preview', l.medicine._id, l.quantity, l.medicine.category],
      queryFn: () => schemeApi.previewScheme(l.medicine._id, l.quantity, l.medicine.category),
      enabled: l.quantity >= 1,
      staleTime: 30_000,
    })),
  });
  const schemeByLineKey = new Map(cart.map((l, i) => [l.key, schemePreviews[i]?.data ?? null]));

  // FR-10.3: flag drug-drug interactions / known allergies against the
  // customer's recorded patient history as items are added, not just at the
  // very end — a pharmacist needs to catch this before totalling the bill.
  const cartMedicineIds = cart.map((l) => l.medicine._id);
  const { data: interactionCheck } = useQuery({
    queryKey: ['pos-interaction-check', customer?._id, cartMedicineIds.join(',')],
    queryFn: () => doctorApi.checkInteractions(customer!._id, cartMedicineIds),
    enabled: !!customer && cartMedicineIds.length > 0,
  });
  const interactionFlags = interactionCheck?.flags ?? [];
  const [interactionsAcknowledged, setInteractionsAcknowledged] = useState(false);
  useEffect(() => { setInteractionsAcknowledged(false); }, [interactionFlags.length, customer?._id]);
  const effectiveDiscountPct = (l: CartLine) => {
    const scheme = schemeByLineKey.get(l.key);
    return scheme ? combineDiscountPct(l.discountPct, scheme.discountPct) : l.discountPct;
  };
  const lineTaxable = (l: CartLine) =>
    round2(round2(l.previewRate * l.unitFactor) * l.quantity * (1 - effectiveDiscountPct(l) / 100));

  const addToCart = async (medicine: Medicine) => {
    let previewRate = 0;
    if (activeBranchId) {
      const batches = await medicineApi.listBatchesForMedicine(medicine._id, activeBranchId);
      const usable = pickFefoPreviewBatch(batches);
      previewRate = usable?.sellingPrice ?? 0;
      if (usable && previewRate === 0) {
        toast.info(`${medicine.name}: batch ${usable.batchNo} has ₹0 selling price.`);
      }
    }
    setCart((prev) => [
      ...prev,
      {
        key: `${medicine._id}-${Date.now()}`,
        medicine,
        quantity: 1,
        unit: medicine.unit || 'strip',
        unitFactor: 1,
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

  const { subtotal, discountTotal, gstTotal, preLoyaltyTotal: previewGrandTotal } = computeBillingPreview({
    lines: cart.map((l) => ({
      rate: round2(l.previewRate * l.unitFactor),
      quantity: l.quantity,
      discountPct: effectiveDiscountPct(l),
      gstPercent: l.medicine.gstPercent,
    })),
  });
  // Mirrors the server's redemption cap (loyalty.service.ts calculateRedemption,
  // 1 point = ₹1) so the payment section below is checked against the same
  // total the server will actually bill — otherwise a redeeming customer's
  // "amount due" looks wrong until the invoice comes back from the API.
  const loyaltyDiscountPreview = customer ? Math.min(redeemPoints, customer.loyaltyPoints, previewGrandTotal) : 0;
  const adjustedGrandTotal = Math.max(0, round2(previewGrandTotal - loyaltyDiscountPreview + roundOff));
  // FR-11.2: co-payment preview when the customer has an insurance policy on
  // file — mirrors insurance.service.ts calculateCopay (claimAmount = bill *
  // coveragePercent/100) so the cashier can quote the patient's actual
  // out-of-pocket share before completing the sale. Purely informational here;
  // the real claim is raised separately from the invoice after checkout.
  const coveragePercent = customer?.insurancePolicy?.coveragePercent;
  const hasInsurance = !!customer?.insurancePolicy?.policyNo && coveragePercent !== undefined;
  const insuranceClaimAmount = hasInsurance ? round2((adjustedGrandTotal * (coveragePercent ?? 0)) / 100) : 0;
  const insuranceCopayAmount = hasInsurance ? round2(adjustedGrandTotal - insuranceClaimAmount) : 0;
  const paidTotal = paymentSplits.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const balanceDue = Math.max(0, round2(adjustedGrandTotal - paidTotal));
  const changeDue = Math.max(0, round2(paidTotal - adjustedGrandTotal));
  const needsPrescriptionRef = cart.some((l) => l.medicine.scheduleType !== ScheduleType.OTC);

  // Mirrors the reference POS's "amount defaults to the total" behavior for the
  // common single-payment case — once the cashier touches a split manually
  // (edits an amount, adds/removes a row) we stop overwriting their input.
  useEffect(() => {
    if (paymentTouched || paymentSplits.length !== 1) return;
    setPaymentSplits([{ mode: paymentSplits[0].mode, amount: adjustedGrandTotal }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adjustedGrandTotal, paymentTouched]);

  const addPaymentSplit = () => {
    setPaymentTouched(true);
    setPaymentSplits((prev) => [...prev, { mode: PaymentMode.CASH, amount: 0 }]);
  };
  const removePaymentSplit = (idx: number) => {
    setPaymentTouched(true);
    setPaymentSplits((prev) => prev.filter((_, i) => i !== idx));
  };
  const updatePaymentSplit = (idx: number, patch: Partial<{ mode: PaymentMode; amount: number }>) => {
    if ('amount' in patch) setPaymentTouched(true);
    setPaymentSplits((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };
  const fillRemaining = (idx: number) => {
    setPaymentTouched(true);
    setPaymentSplits((prev) => {
      const others = prev.reduce((s, p, i) => s + (i === idx ? 0 : Number(p.amount) || 0), 0);
      const remaining = Math.max(0, round2(adjustedGrandTotal - others));
      return prev.map((p, i) => (i === idx ? { ...p, amount: remaining } : p));
    });
  };

  const resetSale = () => {
    setCart([]);
    setCustomer(null);
    setCustomerSearch('');
    setShowNewCustomerForm(false);
    setNewCustName('');
    setNewCustPhone('');
    setPrescriptionRef('');
    setNotes('');
    setRoundOff(0);
    setRedeemPoints(0);
    setPaymentSplits([{ mode: PaymentMode.CASH, amount: 0 }]);
    setPaymentTouched(false);
    setAllowExpiredOverride(false);
    setOverrideReason('');
    setResumingDraftId(null);
    setCompletedInvoice(null);
    setOfflineQueuedAt(null);
  };

  const cartToItems = (): InvoiceItemInput[] =>
    cart.map((l) => ({
      medicineId: l.medicine._id,
      quantity: l.quantity,
      unit: l.unit !== (l.medicine.unit || 'strip') ? l.unit : undefined,
      discountPct: l.discountPct || undefined,
      prescriptionNo: l.prescriptionNo || undefined,
      doctorName: l.doctorName || undefined,
      buyerIdProof: l.buyerIdProof || undefined,
    }));

  const handleCompleteSale = async () => {
    if (!activeBranchId) {
      setError('No active branch selected.');
      return;
    }
    if (cart.length === 0) {
      setError('Add at least one item to the cart.');
      return;
    }
    if (balanceDue > 0 && !customer) {
      setError('A customer must be selected to record a partial/unpaid due.');
      return;
    }
    if (interactionFlags.length > 0 && !interactionsAcknowledged) {
      setError('Acknowledge the drug-interaction/allergy warning before completing the sale.');
      return;
    }
    setError('');
    setSubmitting(true);
    const splits = paymentSplits.filter((p) => p.amount > 0);
    // FR-19.6: a fresh sale (not a held-draft resume, which needs the server's
    // own draft record) can be queued locally when there's no connectivity at
    // checkout, instead of losing the sale — see offlineQueue.ts.
    const newSalePayload: invoiceApi.CreateInvoiceInput = {
      branchId: activeBranchId,
      customerId: customer?._id,
      items: cartToItems(),
      paymentSplits: splits,
      prescriptionRef: prescriptionRef || undefined,
      allowExpiredOverride: allowExpiredOverride || undefined,
      allowInteractionOverride: interactionsAcknowledged || undefined,
      overrideReason: overrideReason || undefined,
      redeemLoyaltyPoints: redeemPoints || undefined,
      roundOff: roundOff || undefined,
      notes: notes || undefined,
    };
    const idempotencyKey = generateIdempotencyKey();
    try {
      const invoice = resumingDraftId
        ? await invoiceApi.confirmDraftInvoice(
            resumingDraftId,
            {
              paymentSplits: splits,
              allowExpiredOverride: allowExpiredOverride || undefined,
              allowInteractionOverride: interactionsAcknowledged || undefined,
              overrideReason: overrideReason || undefined,
              redeemLoyaltyPoints: redeemPoints || undefined,
              roundOff: roundOff || undefined,
            },
            idempotencyKey,
          )
        : await invoiceApi.createInvoice(newSalePayload, idempotencyKey);
      setCompletedInvoice(invoice);
      queryClient.invalidateQueries({ queryKey: ['pos-held-bills'] });
      toast.success('Sale completed');
    } catch (err) {
      const axiosErr = err as { response?: unknown };
      if (!resumingDraftId && (!navigator.onLine || !axiosErr.response)) {
        enqueueOfflineInvoice(newSalePayload, idempotencyKey);
        setOfflineQueuedAt(new Date().toISOString());
        toast.success('No connection — sale saved offline and will sync automatically.');
      } else {
        setError(apiErrorMessage(err, 'Could not complete the sale.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleHoldSale = async () => {
    if (!activeBranchId) {
      setError('No active branch selected.');
      return;
    }
    if (cart.length === 0) {
      setError('Add at least one item to the cart.');
      return;
    }
    setError('');
    setHolding(true);
    try {
      await invoiceApi.createDraftInvoice({
        branchId: activeBranchId,
        customerId: customer?._id,
        items: cartToItems(),
        prescriptionRef: prescriptionRef || undefined,
        notes: notes || undefined,
        estimatedTotal: adjustedGrandTotal,
      });
      toast.success('Sale held. Resume it anytime from Held Bills.');
      queryClient.invalidateQueries({ queryKey: ['pos-held-bills'] });
      resetSale();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not hold this sale.'));
    } finally {
      setHolding(false);
    }
  };

  const handleResumeDraft = async (draft: Invoice) => {
    setHeldBillsOpen(false);
    setError('');
    try {
      const full = await invoiceApi.getInvoice(draft._id);
      const draftItems = full.draftItems ?? [];

      const lines = await Promise.all(
        draftItems.map(async (di) => {
          const medicine = await medicineApi.getMedicine(di.medicineId);
          let previewRate = 0;
          if (activeBranchId) {
            const batches = await medicineApi.listBatchesForMedicine(medicine._id, activeBranchId);
            const usable = batches.find((b) => b.quantity > 0 && !b.isTemperatureExcursion);
            previewRate = usable?.sellingPrice ?? 0;
          }
          const line: CartLine = {
            key: `${medicine._id}-${Date.now()}-${Math.random()}`,
            medicine,
            quantity: di.quantity,
            unit: medicine.unit || 'strip',
            unitFactor: 1,
            discountPct: di.discountPct ?? 0,
            previewRate,
            prescriptionNo: di.prescriptionNo ?? '',
            doctorName: di.doctorName ?? '',
            buyerIdProof: di.buyerIdProof ?? '',
          };
          return line;
        }),
      );

      setCart(lines);
      setPrescriptionRef(full.prescriptionRef ?? '');
      setNotes(full.notes ?? '');
      setResumingDraftId(full._id);
      setPaymentTouched(false);

      const custId = full.customerId ? refId(full.customerId) : undefined;
      if (custId) {
        const fullCustomer = await customerApi.getCustomer(custId);
        setCustomer(fullCustomer);
      } else {
        setCustomer(null);
      }
      toast.success('Held sale resumed — pick up where you left off.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not resume this held sale.'));
    }
  };

  const handleDiscardDraft = async (id: string) => {
    try {
      await invoiceApi.cancelInvoice(id, 'Discarded from Held Bills');
      toast.success('Held sale discarded.');
      queryClient.invalidateQueries({ queryKey: ['pos-held-bills'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not discard this held sale.'));
    }
  };

  const handleCreateCustomer = async () => {
    if (!newCustName.trim() || !newCustPhone.trim()) {
      toast.error('Name and phone are required.');
      return;
    }
    setCreatingCustomer(true);
    try {
      const created = await customerApi.createCustomer({ name: newCustName.trim(), phone: newCustPhone.trim() });
      setCustomer(created);
      setShowNewCustomerForm(false);
      setNewCustName('');
      setNewCustPhone('');
      setCustomerSearch('');
      toast.success('Customer added.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not create customer.'));
    } finally {
      setCreatingCustomer(false);
    }
  };

  const handlePrintReceipt = () => {
    if (!completedInvoice || !business) return;
    printInvoiceTemplate(business.invoiceTemplateKey, invoiceToTemplateData(completedInvoice, business, customer));
  };

  const handleShareWhatsApp = async () => {
    if (!completedInvoice || sharingWa) return;
    setSharingWa(true);
    try {
      let persisted = completedInvoice;
      let shareUrl: string | undefined;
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
        } catch (shareErr) {
          toast.error(apiErrorMessage(shareErr, 'Could not generate invoice link — make sure the latest backend is deployed.'));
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
      toast.error(apiErrorMessage(err, 'Could not prepare WhatsApp invoice message.'));
    } finally {
      setSharingWa(false);
    }
  };

  const handleShareEmail = () => {
    if (!completedInvoice) return;
    const subject = `Invoice ${completedInvoice.invNo ?? ''}`;
    const message = buildWhatsAppInvoiceMessage({
      invoice: completedInvoice,
      customerName: customer?.name,
      pharmacyName: business?.businessName,
    });
    window.location.href = `mailto:${customer?.email ?? ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  };

  if (offlineQueuedAt) {
    return (
      <div className="max-w-lg mx-auto py-10">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="inline-flex h-14 w-14 rounded-full bg-amber-50 text-amber-600 items-center justify-center border border-amber-200 mx-auto">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Sale Saved Offline</h2>
            <p className="text-sm text-slate-400 mt-1">No connection right now — this sale is queued and will sync automatically once you're back online.</p>
          </div>
          <Badge tone="amber">Pending sync</Badge>
          <Button onClick={resetSale} className="w-full">
            Start New Sale
          </Button>
        </div>
      </div>
    );
  }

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
            <Badge tone="slate">Paid {currency(completedInvoice.paidAmount)}</Badge>
            {completedInvoice.dueAmount > 0 && <Badge tone="rose">Due {currency(completedInvoice.dueAmount)}</Badge>}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" size="sm" icon={MessageCircle} onClick={handleShareWhatsApp} loading={sharingWa}>WhatsApp</Button>
            {sharingEnabled && (
              <Button variant="secondary" size="sm" icon={Share2} onClick={() => setShareModalOpen(true)}>Share Invoice</Button>
            )}
            <Button variant="secondary" size="sm" icon={Mail} onClick={handleShareEmail}>Email</Button>
            <Button variant="secondary" size="sm" icon={Printer} onClick={handlePrintReceipt} disabled={!business}>Print</Button>
          </div>
          <Button onClick={resetSale} className="w-full">
            Start New Sale
          </Button>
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
        title="Billing (POS)"
        subtitle="Search medicines, build the cart, and take payment"
        actions={
          <>
            {wholesaleEnabled && (
              <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center bg-slate-100 rounded-xl p-1 text-xs font-semibold h-9">
                <button
                  type="button"
                  className="flex items-center justify-center gap-1.5 px-3 h-7 rounded-lg bg-white text-indigo-600 shadow-sm"
                >
                  <Users className="h-3.5 w-3.5 shrink-0" /> Customer
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/wholesale')}
                  title="Switch to Wholesale Billing"
                  className="flex items-center justify-center gap-1.5 px-3 h-7 rounded-lg text-slate-500 hover:text-slate-700"
                >
                  <Landmark className="h-3.5 w-3.5 shrink-0" /> Wholesaler
                </button>
              </div>
            )}
            <Button
              variant="secondary"
              size="sm"
              icon={Clock}
              onClick={() => setHeldBillsOpen(true)}
              className="flex-1 sm:flex-initial !h-9"
            >
              Held Bills
            </Button>
            <PosCheckInWidget />
          </>
        }
      />

      {resumingDraftId && (
        <div className="flex items-center justify-between gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-700">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <PauseCircle className="h-4 w-4" /> Resuming a held sale — take payment to complete it.
          </div>
          <button onClick={resetSale} className="text-[11px] font-bold underline">Cancel resume</button>
        </div>
      )}

      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <div className="flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2.5 shadow-sm">
                <Search className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
                <input
                  value={medSearch}
                  onChange={(e) => setMedSearch(e.target.value)}
                  placeholder="Search medicine by name, generic name, or barcode…"
                  className="bg-transparent border-none outline-none text-sm w-full text-slate-700 placeholder-slate-400"
                />
              </div>
              {!browseMode && medResults && medResults.docs.length > 0 && (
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
            <button
              type="button"
              onClick={() => setBrowseMode((b) => !b)}
              title={browseMode ? 'Switch to search' : 'Browse all medicines'}
              className={`shrink-0 flex items-center justify-center h-[42px] w-[42px] rounded-xl border shadow-sm ${browseMode ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-200 text-slate-500'}`}
            >
              {browseMode ? <List className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
            </button>
          </div>

          {browseMode && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
              {browseLoading && !browseResults ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-24 rounded-xl bg-slate-100 animate-pulse" />)}
                </div>
              ) : browseResults && browseResults.docs.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {browseResults.docs.map((m) => (
                      <button
                        key={m._id}
                        onClick={() => addToCart(m)}
                        className="text-left p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
                      >
                        <div className="text-sm font-semibold text-slate-800 truncate">{m.name}</div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{m.genericName || '—'}</div>
                        <div className="flex items-center justify-between mt-2">
                          <Badge tone={m.scheduleType === 'OTC' ? 'slate' : 'amber'}>{m.scheduleType}</Badge>
                          <span className="text-[10.5px] font-bold text-slate-400">GST {m.gstPercent}%</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      disabled={browsePage <= 1}
                      onClick={() => setBrowsePage((p) => Math.max(1, p - 1))}
                      className="text-xs font-semibold text-slate-500 disabled:opacity-40"
                    >
                      ← Prev
                    </button>
                    <span className="text-[11px] text-slate-400">Page {browsePage} of {browseResults.totalPages}</span>
                    <button
                      disabled={browsePage >= browseResults.totalPages}
                      onClick={() => setBrowsePage((p) => p + 1)}
                      className="text-xs font-semibold text-indigo-600 disabled:opacity-40 disabled:text-slate-400"
                    >
                      Next →
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400 text-center py-6">No medicines found.</p>
              )}
            </div>
          )}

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
                            {schemeByLineKey.get(l.key) && (
                              <div className="text-[10px] font-bold text-emerald-600 mt-0.5">
                                {schemeByLineKey.get(l.key)!.schemeName} applied
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 w-28">
                            <div className="space-y-1">
                              <Input
                                type="number"
                                min={1}
                                value={l.quantity}
                                onChange={(e) => updateLine(l.key, { quantity: Math.max(1, Number(e.target.value)) })}
                                className="py-1! px-2! text-xs"
                              />
                              {l.medicine.unitConversions && l.medicine.unitConversions.length > 0 && (
                                <select
                                  value={l.unit}
                                  onChange={(e) => {
                                    const nextUnit = e.target.value;
                                    const baseUnit = l.medicine.unit || 'strip';
                                    const factor = nextUnit === baseUnit
                                      ? 1
                                      : (l.medicine.unitConversions?.find((u) => u.unit === nextUnit)?.factorToBase ?? 1);
                                    updateLine(l.key, { unit: nextUnit, unitFactor: factor });
                                  }}
                                  className="w-full rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-700"
                                >
                                  <option value={l.medicine.unit || 'strip'}>{l.medicine.unit || 'strip'}</option>
                                  {l.medicine.unitConversions.map((u) => (
                                    <option key={u.unit} value={u.unit}>{u.unit}</option>
                                  ))}
                                </select>
                              )}
                            </div>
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
                          <td className="px-3 py-2.5 text-slate-600">{currency(round2(l.previewRate * l.unitFactor))}</td>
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
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
                  {hasInsurance && (
                    <div className="mt-1">
                      <Badge tone="indigo">Insured · {customer!.insurancePolicy!.insurerName || 'Policy'} · {coveragePercent}% covered</Badge>
                    </div>
                  )}
                </div>
                <button onClick={() => setCustomer(null)} className="text-slate-400 hover:text-rose-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : showNewCustomerForm ? (
              <div className="space-y-2 bg-slate-50 rounded-xl p-3">
                <Input value={newCustName} onChange={(e) => setNewCustName(e.target.value)} placeholder="Customer name" className="text-xs" />
                <Input value={newCustPhone} onChange={(e) => setNewCustPhone(e.target.value)} placeholder="Phone number" className="text-xs" />
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" className="flex-1" onClick={() => setShowNewCustomerForm(false)} disabled={creatingCustomer}>
                    Cancel
                  </Button>
                  <Button size="sm" className="flex-1" onClick={handleCreateCustomer} loading={creatingCustomer}>
                    Add Customer
                  </Button>
                </div>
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
                <button
                  type="button"
                  onClick={() => { setShowNewCustomerForm(true); setNewCustPhone(/^\d{4,}$/.test(customerSearch.trim()) ? customerSearch.trim() : ''); setNewCustName(/^\d{4,}$/.test(customerSearch.trim()) ? '' : customerSearch.trim()); }}
                  className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <UserPlus className="h-3 w-3" /> New customer
                </button>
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
            {loyaltyDiscountPreview > 0 && (
              <div className="flex justify-between text-sm text-indigo-600"><span>Loyalty Discount</span><span>−{currency(loyaltyDiscountPreview)}</span></div>
            )}
            <div className="flex items-center justify-between text-sm text-slate-600 gap-2">
              <span className="whitespace-nowrap">Round Off</span>
              <div className="w-20 shrink-0">
                <Input
                  type="number"
                  step={0.01}
                  value={roundOff}
                  onChange={(e) => setRoundOff(Number(e.target.value))}
                  className="py-1! px-2! text-xs text-right"
                />
              </div>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-800 pt-2 border-t border-slate-100">
              <span>Est. Grand Total</span><span>{currency(adjustedGrandTotal)}</span>
            </div>
            <p className="text-[10px] text-slate-400">Server recomputes this from live batch prices on submit — should match unless stock changed mid-sale.</p>
            {hasInsurance && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-1.5">
                <div className="text-[10.5px] font-bold text-indigo-700 uppercase tracking-wider">Insurance Co-payment ({coveragePercent}% coverage)</div>
                <div className="flex justify-between text-xs text-indigo-700"><span>Insurer share (claimable)</span><span className="font-semibold">{currency(insuranceClaimAmount)}</span></div>
                <div className="flex justify-between text-xs font-bold text-indigo-800"><span>Patient co-pay (collect now)</span><span>{currency(insuranceCopayAmount)}</span></div>
                <p className="text-[10px] text-indigo-500">Raise the insurance claim for the insurer's share from Insurance → Claims after this sale.</p>
              </div>
            )}
            <FormField label="Order Notes" hint="Optional">
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Gift wrap, call before delivery…" className="text-xs" />
            </FormField>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Payment</h3>
              <button onClick={addPaymentSplit} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                <Plus className="h-3 w-3" /> Split
              </button>
            </div>
            {paymentSplits.map((p, i) => (
              <div key={i} className="space-y-1.5 pb-2 border-b border-slate-50 last:border-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <Select value={p.mode} onChange={(e) => updatePaymentSplit(i, { mode: e.target.value as PaymentMode })} className="py-1.5! text-xs flex-1">
                    {Object.values(PaymentMode).map((m) => (
                      <option key={m} value={m}>{PAYMENT_MODE_LABELS[m]}</option>
                    ))}
                  </Select>
                  {paymentSplits.length > 1 && (
                    <button onClick={() => removePaymentSplit(i)} className="shrink-0 text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold pointer-events-none">₹</span>
                    <Input
                      type="number"
                      min={0}
                      value={p.amount}
                      onChange={(e) => updatePaymentSplit(i, { amount: Number(e.target.value) })}
                      className="py-1.5! pl-5! text-xs w-full"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => fillRemaining(i)}
                    title="Fill remaining balance"
                    className="shrink-0 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[10.5px] font-bold text-slate-500 hover:bg-slate-50 hover:text-indigo-600"
                  >
                    Full
                  </button>
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-100 space-y-1">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Total Paid</span><span className="font-semibold text-slate-700">{currency(paidTotal)}</span>
              </div>
              {changeDue > 0 ? (
                <div className="flex justify-between text-xs font-bold text-emerald-600">
                  <span>Change to Return</span><span>{currency(changeDue)}</span>
                </div>
              ) : balanceDue > 0 ? (
                <div className="flex justify-between text-xs font-bold text-amber-600">
                  <span>Balance Due</span><span>{currency(balanceDue)}</span>
                </div>
              ) : (
                cart.length > 0 && (
                  <div className="flex justify-between text-xs font-bold text-emerald-600">
                    <span>Fully Paid</span><span>✓</span>
                  </div>
                )
              )}
            </div>

            {balanceDue > 0 && !customer && (
              <p className="text-[10.5px] text-rose-500">A customer must be selected to record a partial/unpaid due.</p>
            )}

            {interactionFlags.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
                <div className="text-xs font-bold text-amber-800">⚠ Drug interaction / allergy warning</div>
                <ul className="space-y-1">
                  {interactionFlags.map((f) => (
                    <li key={f.medicineId} className="text-[11px] text-amber-700">
                      <span className="font-semibold">{f.medicineName}:</span> {f.reasons.join('; ')}
                    </li>
                  ))}
                </ul>
                <label className="flex items-center gap-2 text-[11px] font-semibold text-amber-800">
                  <input type="checkbox" checked={interactionsAcknowledged} onChange={(e) => setInteractionsAcknowledged(e.target.checked)} />
                  I've reviewed this and confirm it's safe to dispense
                </label>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={handleHoldSale}
              loading={holding}
              disabled={cart.length === 0 || !!resumingDraftId}
              title={resumingDraftId ? 'This sale is already held — resuming it now.' : undefined}
            >
              Hold Sale
            </Button>
            <Button className="flex-1" size="md" onClick={handleCompleteSale} loading={submitting} disabled={cart.length === 0}>
              Complete Sale
            </Button>
          </div>
        </div>
      </div>

      {heldBillsOpen && (
        <Drawer title="Held Bills" subtitle="Resume or discard a saved sale" onClose={() => setHeldBillsOpen(false)}>
          {heldBillsLoading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />)}
            </div>
          ) : !heldBills || heldBills.docs.length === 0 ? (
            <EmptyState icon={PauseCircle} title="No held bills" message="Sales you hold at the counter will show up here." />
          ) : (
            <div className="space-y-2.5">
              {heldBills.docs.map((d) => (
                <div key={d._id} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800">
                      {typeof d.customerId === 'object' && d.customerId ? d.customerId.name : 'Walk-in'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {(d.draftItems ?? []).length} item{(d.draftItems ?? []).length === 1 ? '' : 's'} · {new Date(d.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </div>
                    {typeof d.estimatedTotal === 'number' && (
                      <div className="text-xs font-bold text-slate-600 mt-0.5">Est. {currency(d.estimatedTotal)}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button size="sm" onClick={() => handleResumeDraft(d)}>Resume</Button>
                    <button
                      onClick={() => handleDiscardDraft(d._id)}
                      title="Discard"
                      className="h-8 w-8 rounded-lg bg-red-50 text-red-500 flex items-center justify-center"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Drawer>
      )}
    </div>
  );
};

// FR-14.2: staff attendance check-in/out achievable right from the POS
// terminal, not only from the dedicated HR & Payroll page — the backend
// already had /hr/attendance/check-in|out accept a `source`, this is the
// first caller that actually sends 'pos'. Real biometric hardware (fingerprint/
// face scanner wired to the terminal) is out of scope without physical
// hardware to integrate against; this covers the software side of "check in
// from the terminal you're already standing at".
const PosCheckInWidget: React.FC = () => {
  const queryClient = useQueryClient();
  const [acting, setActing] = useState(false);

  const { data: mine } = useQuery({
    queryKey: ['pos-my-attendance'],
    queryFn: hrApi.getMyAttendanceToday,
  });

  const checkedIn = !!mine?.checkIn;
  const checkedOut = !!mine?.checkOut;

  const handleClick = async () => {
    setActing(true);
    try {
      if (!checkedIn) {
        await hrApi.checkIn('pos');
        toast.success('Checked in for today');
      } else if (!checkedOut) {
        await hrApi.checkOut('pos');
        toast.success('Checked out — see you tomorrow');
      }
      queryClient.invalidateQueries({ queryKey: ['pos-my-attendance'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not record attendance.'));
    } finally {
      setActing(false);
    }
  };

  if (checkedIn && checkedOut) {
    return (
      <Badge tone="emerald" className="flex-1 sm:flex-initial justify-center !h-9 !px-3 inline-flex items-center">
        <Fingerprint className="h-3.5 w-3.5 mr-1.5 inline shrink-0" /> Shift complete
      </Badge>
    );
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      icon={checkedIn ? LogOut : LogIn}
      onClick={handleClick}
      loading={acting}
      className="flex-1 sm:flex-initial !h-9"
      title="Staff attendance — check in/out from this terminal"
    >
      {checkedIn ? 'Check Out' : 'Check In'}
    </Button>
  );
};

export default Billing;
