import React, { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Pencil, Camera, Receipt, Wallet, ScrollText, Gift, User,
  Mail, Phone, MessageCircle, Tag, FileText, Copy, Plus, Printer,
} from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { Badge, StatusBadge, type BadgeTone } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Select, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { PaymentMode, PAYMENT_MODE_LABELS, CUSTOMER_SOURCE_LABELS, type Customer } from '@/shared/types';
import * as customerApi from '../api/customer.api';
import * as paymentApi from '../api/payment.api';
import * as invoiceApi from '@/features/invoice/api/invoice.api';
import { generateIdempotencyKey } from '@/shared/lib/offlineQueue';
import { invoiceToTemplateData } from '@/features/invoice/lib/toTemplateData';
import { printInvoiceTemplate } from '@/features/invoice/lib/printInvoice';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

type Tab = 'overview' | 'sales' | 'payments' | 'ledger' | 'rewards';
const TABS: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overview', label: 'Overview', icon: User },
  { key: 'sales', label: 'Sales', icon: Receipt },
  { key: 'payments', label: 'Payments', icon: Wallet },
  { key: 'ledger', label: 'Ledger', icon: ScrollText },
  { key: 'rewards', label: 'Rewards', icon: Gift },
];

const SEGMENT: { min: number; label: string; tone: BadgeTone }[] = [
  { min: 100000, label: 'Platinum', tone: 'purple' },
  { min: 50000, label: 'Gold', tone: 'amber' },
  { min: 15000, label: 'Silver', tone: 'slate' },
  { min: 0, label: 'Bronze', tone: 'rose' },
];
const segmentFor = (totalSpent: number) => SEGMENT.find((s) => totalSpent >= s.min)!;

interface Props {
  customer: Customer;
  onClose: () => void;
  onEdit: (customer: Customer) => void;
}

export const CustomerDetailDrawer: React.FC<Props> = ({ customer, onClose, onEdit }) => {
  const [tab, setTab] = useState<Tab>('overview');
  const queryClient = useQueryClient();
  const business = useSessionStore((s) => s.business);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: fresh } = useQuery({
    queryKey: ['customer', customer._id],
    queryFn: () => customerApi.getCustomer(customer._id),
    initialData: customer,
  });
  const c = fresh ?? customer;
  const segment = segmentFor(c.totalSpent);

  const photoMutation = useMutation({
    mutationFn: (file: File) => customerApi.uploadCustomerPhoto(c._id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', c._id] });
      toast.success('Photo updated.');
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not upload photo.')),
  });

  const handlePhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) photoMutation.mutate(file);
  };

  return (
    <Drawer title={c.name} subtitle={`${c.customerId ?? ''} · ${c.phone}`} onClose={onClose} widthClass="max-w-3xl">
      <div className="space-y-5">
        {/* Header card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative shrink-0 mx-auto sm:mx-0">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold overflow-hidden">
              {c.profileImageUrl ? <img src={c.profileImageUrl} alt="" className="h-full w-full object-cover" /> : c.name.slice(0, 2).toUpperCase()}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={photoMutation.isPending}
              className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-indigo-600"
              title="Change photo"
            >
              <Camera className="h-3 w-3" />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoPick} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold text-slate-900">{c.name}</p>
              <Badge tone={segment.tone}>{segment.label}</Badge>
              <Badge tone={c.isActive ? 'emerald' : 'slate'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
            </div>
            <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-400 flex-wrap">
              <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone}</span>
              {c.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {c.email}</span>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 max-w-sm">
              {[
                ['Orders', c.totalOrders],
                ['Spent', currency(c.totalSpent)],
                ['Due', currency(c.outstandingDue)],
                ['Points', c.loyaltyPoints],
              ].map(([label, value]) => (
                <div key={label as string} className="text-center">
                  <p className="text-sm font-bold text-slate-800">{value}</p>
                  <p className="text-[9.5px] text-slate-400 uppercase tracking-wide">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <Button variant="secondary" size="sm" icon={Pencil} onClick={() => onEdit(c)} className="shrink-0 self-start">
            Edit
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                tab === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon className="h-3 w-3" /> {label}
            </button>
          ))}
        </div>

        {tab === 'overview' && <OverviewTab customer={c} />}
        {tab === 'sales' && <SalesTab customer={c} business={business} />}
        {tab === 'payments' && <PaymentsTab customer={c} />}
        {tab === 'ledger' && <LedgerTab customer={c} />}
        {tab === 'rewards' && <RewardsTab customer={c} />}
      </div>
    </Drawer>
  );
};

// ── Overview ──────────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value?: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex justify-between text-xs py-1.5 border-b border-slate-50 last:border-0">
      <span className="text-slate-400">{label}</span>
      <span className="font-semibold text-slate-700 text-right">{value}</span>
    </div>
  );
}

function OverviewTab({ customer: c }: { customer: Customer }) {
  const typeName = typeof c.customerTypeId === 'object' ? c.customerTypeId?.name : undefined;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2">Contact</h3>
        <InfoRow label="Alt. Phone" value={c.altPhone} />
        <InfoRow label="WhatsApp" value={c.whatsappNumber} />
        <InfoRow label="Alt. Email" value={c.altEmail} />
        <InfoRow label="Address" value={[c.address?.addressLine, c.address?.city, c.address?.state, c.address?.pinCode].filter(Boolean).join(', ') || undefined} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2">Personal</h3>
        <InfoRow label="Gender" value={c.gender ? c.gender.charAt(0).toUpperCase() + c.gender.slice(1) : undefined} />
        <InfoRow label="Occupation" value={c.occupation} />
        <InfoRow label="Date of Birth" value={c.dob ? new Date(c.dob).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : undefined} />
        <InfoRow label="Anniversary" value={c.anniversaryDate ? new Date(c.anniversaryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : undefined} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2">Marketing</h3>
        <InfoRow label="Customer Type" value={typeName} />
        <InfoRow label="Source" value={c.source ? CUSTOMER_SOURCE_LABELS[c.source] : undefined} />
        <div className="flex items-center gap-3 mt-2 pt-2 border-t border-slate-50">
          <MessageCircle className="h-3.5 w-3.5 text-slate-300" />
          {(['email', 'sms', 'whatsapp'] as const).map((k) => (
            <span key={k} className={`text-[10px] font-semibold capitalize px-1.5 py-0.5 rounded ${c.communicationPreferences?.[k] ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
              {k}
            </span>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2">Documents</h3>
        <InfoRow label="GSTIN" value={c.documents?.gstNumber} />
        <InfoRow label="PAN" value={c.documents?.panNumber} />
        <InfoRow label="Aadhaar" value={c.documents?.aadhaarNumber} />
      </div>

      {(c.tags?.length ?? 0) > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:col-span-2">
          <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Tag className="h-3 w-3" /> Tags
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(c.tags ?? []).map((t) => <Badge key={t} tone="indigo">{t}</Badge>)}
          </div>
        </div>
      )}

      {c.notes && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:col-span-2">
          <h3 className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <FileText className="h-3 w-3" /> Notes
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{c.notes}</p>
        </div>
      )}
    </div>
  );
}

// ── Sales ─────────────────────────────────────────────────────────────────

function SalesTab({ customer, business }: { customer: Customer; business: ReturnType<typeof useSessionStore.getState>['business'] }) {
  const { data, isLoading } = useQuery({
    queryKey: ['customer-sales', customer._id],
    queryFn: () => invoiceApi.listInvoices({ customerId: customer._id, limit: 50 }),
  });
  const invoices = data?.docs ?? [];

  if (isLoading) return <div className="h-32 rounded-2xl bg-slate-100 animate-pulse" />;
  if (invoices.length === 0) {
    return <div className="bg-white rounded-2xl border border-slate-200"><EmptyState icon={Receipt} title="No sales yet" message="Invoices for this customer will show up here." /></div>;
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            {['Invoice', 'Date', 'Status', 'Total', 'Due', ''].map((h) => (
              <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {invoices.map((inv) => (
            <tr key={inv._id}>
              <td className="px-3 py-2.5 font-semibold text-slate-700">{inv.invNo ?? '—'}</td>
              <td className="px-3 py-2.5 text-slate-500">{new Date(inv.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
              <td className="px-3 py-2.5"><StatusBadge status={inv.status} /></td>
              <td className="px-3 py-2.5 font-semibold text-slate-700">{currency(inv.grandTotal)}</td>
              <td className="px-3 py-2.5">{inv.dueAmount > 0 ? <span className="text-rose-600 font-semibold">{currency(inv.dueAmount)}</span> : '—'}</td>
              <td className="px-3 py-2.5 text-right">
                {business && (
                  <button
                    onClick={() => printInvoiceTemplate(business.invoiceTemplateKey, invoiceToTemplateData(inv, business, customer))}
                    title="Print"
                    className="text-slate-400 hover:text-indigo-600"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Payments ──────────────────────────────────────────────────────────────

function PaymentsTab({ customer }: { customer: Customer }) {
  const queryClient = useQueryClient();
  const [recording, setRecording] = useState(false);
  const [amount, setAmount] = useState(0);
  const [mode, setMode] = useState<PaymentMode>(PaymentMode.CASH);
  const [note, setNote] = useState('');
  const idempotencyKeyRef = useRef<string | null>(null);

  const { data: payments, isLoading } = useQuery({
    queryKey: ['customer-payments', customer._id],
    queryFn: () => paymentApi.listCustomerPayments(customer._id),
  });

  const recordMutation = useMutation({
    mutationFn: () => {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = generateIdempotencyKey();
      }
      return paymentApi.recordPayment(
        { customerId: customer._id, amount, mode, note: note || undefined },
        idempotencyKeyRef.current,
      );
    },
    onSuccess: () => {
      idempotencyKeyRef.current = null;
      toast.success('Payment recorded.');
      queryClient.invalidateQueries({ queryKey: ['customer-payments', customer._id] });
      queryClient.invalidateQueries({ queryKey: ['customer', customer._id] });
      queryClient.invalidateQueries({ queryKey: ['customer-sales', customer._id] });
      queryClient.invalidateQueries({ queryKey: ['customer-ledger', customer._id] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customers-pending-dues'] });
      queryClient.invalidateQueries({ queryKey: ['customers-stats'] });
      setRecording(false);
      setAmount(0);
      setNote('');
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not record payment.')),
  });

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        {customer.outstandingDue > 0 && (
          <Button size="sm" icon={Plus} onClick={() => { idempotencyKeyRef.current = null; setRecording((r) => !r); setAmount(customer.outstandingDue); }}>
            Record Payment
          </Button>
        )}
      </div>

      {recording && (
        <div className="bg-white rounded-2xl border border-indigo-200 p-4 space-y-3">
          <p className="text-xs text-slate-500">Outstanding due: <span className="font-bold text-rose-600">{currency(customer.outstandingDue)}</span> — settles oldest unpaid invoices first.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Amount</label>
              <Input type="number" min={0} max={customer.outstandingDue} value={amount} onChange={(e) => { idempotencyKeyRef.current = null; setAmount(Number(e.target.value)); }} />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Mode</label>
              <Select value={mode} onChange={(e) => { idempotencyKeyRef.current = null; setMode(e.target.value as PaymentMode); }}>
                {Object.values(PaymentMode).map((m) => <option key={m} value={m}>{PAYMENT_MODE_LABELS[m]}</option>)}
              </Select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Note</label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setRecording(false)}>Cancel</Button>
            <Button size="sm" onClick={() => recordMutation.mutate()} loading={recordMutation.isPending} disabled={amount <= 0}>
              Record {currency(amount)}
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
      ) : !payments || payments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200"><EmptyState icon={Wallet} title="No payments yet" message="Payments recorded against this customer will show up here." /></div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Date', 'Mode', 'Amount', 'Note'].map((h) => (
                  <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="px-3 py-2.5 text-slate-500">{new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td className="px-3 py-2.5"><Badge tone="slate">{PAYMENT_MODE_LABELS[p.mode]}</Badge></td>
                  <td className="px-3 py-2.5 font-semibold text-emerald-600">{currency(p.amount)}</td>
                  <td className="px-3 py-2.5 text-slate-500">{p.note ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Ledger ────────────────────────────────────────────────────────────────

function LedgerTab({ customer }: { customer: Customer }) {
  const { data: ledger, isLoading } = useQuery({
    queryKey: ['customer-ledger', customer._id],
    queryFn: () => customerApi.getCustomerLedger(customer._id),
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            {['Date', 'Type', 'Reference', 'Amount', 'Balance'].map((h) => (
              <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {isLoading ? (
            <tr><td colSpan={5} className="px-3 py-8 text-center text-xs text-slate-400">Loading…</td></tr>
          ) : !ledger || ledger.length === 0 ? (
            <tr><td colSpan={5} className="px-3 py-8"><EmptyState title="No transactions yet" message="Invoices and payments for this customer will show up here." /></td></tr>
          ) : (
            ledger.map((entry, i) => (
              <tr key={`${entry.reference}-${i}`} className="hover:bg-slate-50/60">
                <td className="px-3 py-2.5 text-slate-600">{new Date(entry.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                <td className="px-3 py-2.5"><Badge tone={entry.type === 'invoice' ? 'amber' : 'emerald'}>{entry.type}</Badge></td>
                <td className="px-3 py-2.5 font-semibold text-slate-700">{entry.reference}</td>
                <td className={`px-3 py-2.5 font-semibold ${entry.type === 'invoice' ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {entry.type === 'invoice' ? '+' : '−'}{currency(entry.amount)}
                </td>
                <td className="px-3 py-2.5 text-slate-600">{currency(entry.balance)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

// ── Rewards ───────────────────────────────────────────────────────────────

function RewardsTab({ customer }: { customer: Customer }) {
  const { data: referrals, isLoading } = useQuery({
    queryKey: ['customer-referrals', customer._id],
    queryFn: () => customerApi.getCustomerReferrals(customer._id),
  });
  const rewarded = (referrals ?? []).filter((r) => r.rewarded).length;
  const pending = (referrals ?? []).length - rewarded;

  const copyCode = () => {
    if (customer.customerId) {
      navigator.clipboard.writeText(customer.customerId);
      toast.success('Referral code copied.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl p-4 text-white flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-white/70">This customer's referral code</p>
          <p className="text-lg font-extrabold font-mono">{customer.customerId ?? '—'}</p>
        </div>
        <button onClick={copyCode} className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-semibold">
          <Copy className="h-3.5 w-3.5" /> Copy
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-3 text-center">
          <p className="text-xl font-extrabold text-slate-800">{referrals?.length ?? 0}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Total Referrals</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-3 text-center">
          <p className="text-xl font-extrabold text-emerald-600">{rewarded}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Rewarded</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-3 text-center">
          <p className="text-xl font-extrabold text-amber-600">{pending}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Pending</p>
        </div>
      </div>

      {isLoading ? (
        <div className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
      ) : !referrals || referrals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200"><EmptyState icon={Gift} title="No referrals yet" message="Customers referred using this code will show up here." /></div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Customer', 'Orders', 'Joined', 'Status'].map((h) => (
                  <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {referrals.map((r) => (
                <tr key={r._id}>
                  <td className="px-3 py-2.5 font-semibold text-slate-700">{r.name} <span className="text-slate-400 font-normal">· {r.phone}</span></td>
                  <td className="px-3 py-2.5 text-slate-600">{r.totalOrders}</td>
                  <td className="px-3 py-2.5 text-slate-500">{new Date(r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td className="px-3 py-2.5"><Badge tone={r.rewarded ? 'emerald' : 'amber'}>{r.rewarded ? 'Rewarded' : 'Pending'}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default CustomerDetailDrawer;
