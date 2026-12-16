import React, { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  User, Package, CreditCard, Landmark, Phone, Mail, Globe, MapPin,
  Star, Wallet, TrendingUp, ShoppingCart, Pencil, Pill, KeyRound,
} from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { BankDetails } from '@/shared/components/bank/BankDetails';
import { BankEntityModel, SUPPLIER_TYPE_LABELS, type Supplier, type PurchaseOrder } from '@/shared/types';
import * as supplierApi from '../api/supplier.api';
import { generateIdempotencyKey } from '@/shared/lib/offlineQueue';
import * as purchaseOrderApi from '../../purchase-order/api/purchaseOrder.api';
import { PODetailDrawer } from '../../purchase-order/pages/PODetailDrawer';
import { SupplierFormDrawer } from './SupplierFormDrawer';
import { SupplierMedicinesTab } from './SupplierMedicinesTab';
import { SupplierPortalTab } from './SupplierPortalTab';

const currency = (n: number) => `₹${(n ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

type Tab = 'overview' | 'medicines' | 'orders' | 'payments' | 'bank' | 'portal';

function StatCard({ icon, label, value, tone = 'indigo' }: { icon: React.ReactNode; label: string; value: string; tone?: 'indigo' | 'emerald' | 'amber' | 'rose' }) {
  const toneCls: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center gap-3">
      <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${toneCls[tone]}`}>{icon}</div>
      <div className="min-w-0">
        <div className="text-sm font-bold text-slate-800 truncate">{value}</div>
        <div className="text-[11px] text-slate-400">{label}</div>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value?: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 h-6 w-6 shrink-0 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">{icon}</span>
      <div className="min-w-0">
        <div className="text-[10px] text-slate-400">{label}</div>
        <div className="text-sm font-semibold text-slate-700 truncate">{value}</div>
      </div>
    </div>
  );
}

export const SupplierDetailDrawer: React.FC<{ supplierId: string; onClose: () => void }> = ({ supplierId, onClose }) => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('overview');
  const [editing, setEditing] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [poDetail, setPoDetail] = useState<PurchaseOrder | null>(null);

  const { data: supplier, refetch } = useQuery({
    queryKey: ['supplier', supplierId],
    queryFn: () => supplierApi.getSupplier(supplierId),
  });

  const { data: orders, isLoading: ordersLoading } = useQuery({
    queryKey: ['supplier-orders', supplierId],
    queryFn: () => purchaseOrderApi.listPurchaseOrders({ supplierId, limit: 50 }),
    enabled: tab === 'orders',
  });

  const { data: payments, isLoading: paymentsLoading } = useQuery({
    queryKey: ['supplier-payments', supplierId],
    queryFn: () => supplierApi.listSupplierPayments(supplierId),
    enabled: tab === 'payments',
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['supplier', supplierId] });
    queryClient.invalidateQueries({ queryKey: ['supplier-payments', supplierId] });
    queryClient.invalidateQueries({ queryKey: ['suppliers'] });
  };

  if (!supplier) {
    return (
      <Drawer title="Supplier" onClose={onClose} widthClass="max-w-3xl">
        <div className="py-16 text-center text-sm text-slate-400">Loading…</div>
      </Drawer>
    );
  }

  const initials = supplier.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <>
      <Drawer
        title={supplier.name}
        subtitle={`${supplier.supplierId ?? ''} · ${supplier.supplierType ? SUPPLIER_TYPE_LABELS[supplier.supplierType] : 'Supplier'}`}
        onClose={onClose}
        widthClass="max-w-3xl"
      >
        <div className="space-y-4">
          {/* Hero */}
          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-800 p-5 text-white">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-white/20 flex items-center justify-center text-xl font-bold shrink-0">{initials}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <StatusBadge status={supplier.status} />
                  {supplier.ratingScore > 0 && (
                    <span className="flex items-center gap-1 text-xs text-white/80"><Star className="h-3 w-3 fill-current" /> {supplier.ratingScore.toFixed(1)}</span>
                  )}
                </div>
                <div className="text-lg font-bold truncate">{supplier.name}</div>
                {supplier.brandName && <div className="text-xs text-white/70">{supplier.brandName}</div>}
              </div>
              <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(true)} className="!bg-white/10 !border-white/20 !text-white shrink-0">
                Edit
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard icon={<Wallet className="h-4 w-4" />} label="Payable Balance" value={currency(supplier.payableBalance)} tone={supplier.payableBalance > 0 ? 'amber' : 'emerald'} />
            <StatCard icon={<TrendingUp className="h-4 w-4" />} label="Total Purchases" value={currency(supplier.stats?.totalPurchaseAmount ?? 0)} />
            <StatCard icon={<ShoppingCart className="h-4 w-4" />} label="Total Orders" value={String(supplier.stats?.totalOrders ?? 0)} />
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200">
            {([
              ['overview', 'Overview', User],
              ['medicines', 'Medicines', Pill],
              ['orders', 'Purchase Orders', Package],
              ['payments', 'Payments', CreditCard],
              ['bank', 'Bank', Landmark],
              ['portal', 'Portal', KeyRound],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                  tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-slate-200 rounded-xl p-4">
                <InfoRow icon={<Phone className="h-3 w-3" />} label="Phone" value={supplier.phone} />
                <InfoRow icon={<Phone className="h-3 w-3" />} label="Alternate Number" value={supplier.alternateNumber} />
                <InfoRow icon={<Mail className="h-3 w-3" />} label="Email" value={supplier.email} />
                <InfoRow icon={<Globe className="h-3 w-3" />} label="Website" value={supplier.website} />
                <InfoRow icon={<CreditCard className="h-3 w-3" />} label="GSTIN" value={supplier.gstin} />
                <InfoRow icon={<CreditCard className="h-3 w-3" />} label="PAN Number" value={supplier.panNumber} />
                <InfoRow icon={<CreditCard className="h-3 w-3" />} label="Payment Terms" value={`${supplier.paymentTermsDays} days`} />
                <InfoRow
                  icon={<MapPin className="h-3 w-3" />}
                  label="Address"
                  value={supplier.address?.addressLine ? [supplier.address.addressLine, supplier.address.city, supplier.address.state].filter(Boolean).join(', ') : undefined}
                />
              </div>
              {supplier.contactPersons && supplier.contactPersons.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-3">Contact Persons</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {supplier.contactPersons.map((cp, i) => (
                      <div key={i} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                        <div className="text-sm font-semibold text-slate-700">{cp.name}</div>
                        {cp.designation && <div className="text-[11px] text-slate-400">{cp.designation}</div>}
                        <div className="text-xs text-slate-500 mt-1">{cp.phone}{cp.email ? ` · ${cp.email}` : ''}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {supplier.notes && (
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2">Notes</div>
                  <p className="text-sm text-slate-600 leading-relaxed">{supplier.notes}</p>
                </div>
              )}
            </div>
          )}

          {tab === 'medicines' && <SupplierMedicinesTab supplierId={supplierId} />}

          {tab === 'orders' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {['PO Number', 'Items', 'Total', 'Status'].map((h) => (
                        <th key={h} className="text-left px-4 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ordersLoading ? (
                      <tr><td colSpan={4} className="px-4 py-8 text-center text-xs text-slate-400">Loading…</td></tr>
                    ) : !orders || orders.docs.length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-8"><EmptyState title="No purchase orders" message="Orders raised with this supplier will appear here." /></td></tr>
                    ) : (
                      orders.docs.map((po) => (
                        <tr key={po._id} className="hover:bg-slate-50/60 cursor-pointer" onClick={() => setPoDetail(po)}>
                          <td className="px-4 py-2.5 font-semibold text-slate-700">{po.poNumber}</td>
                          <td className="px-4 py-2.5 text-slate-600">{po.items.length}</td>
                          <td className="px-4 py-2.5 text-slate-600">{currency(po.totalAmount)}</td>
                          <td className="px-4 py-2.5"><StatusBadge status={po.status} /></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button size="sm" icon={Wallet} onClick={() => setPayModalOpen(true)} disabled={supplier.payableBalance <= 0}>
                  Record Payment
                </Button>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        {['Date', 'Amount', 'Method', 'Reference', 'By'].map((h) => (
                          <th key={h} className="text-left px-4 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paymentsLoading ? (
                        <tr><td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-400">Loading…</td></tr>
                      ) : !payments || payments.length === 0 ? (
                        <tr><td colSpan={5} className="px-4 py-8"><EmptyState title="No payments recorded" message="Payments you make to this supplier will appear here." /></td></tr>
                      ) : (
                        payments.map((p) => (
                          <tr key={p._id} className="hover:bg-slate-50/60">
                            <td className="px-4 py-2.5 text-slate-600">{new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                            <td className="px-4 py-2.5 font-semibold text-slate-700">{currency(p.amount)}</td>
                            <td className="px-4 py-2.5"><Badge tone="slate">{p.method}</Badge></td>
                            <td className="px-4 py-2.5 text-slate-500">{p.reference || '—'}</td>
                            <td className="px-4 py-2.5 text-slate-500">{p.createdBy?.name ?? '—'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'bank' && (
            <BankDetails
              entityId={supplier._id}
              entityModel={BankEntityModel.SUPPLIER}
              title="Bank Accounts"
              subtitle="Accounts used to pay this supplier"
            />
          )}

          {tab === 'portal' && <SupplierPortalTab supplierId={supplier._id} />}
        </div>
      </Drawer>

      {editing && (
        <SupplierFormDrawer
          supplier={supplier}
          onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); refresh(); refetch(); }}
        />
      )}

      {payModalOpen && (
        <RecordPaymentModal
          supplier={supplier}
          onClose={() => setPayModalOpen(false)}
          onRecorded={() => { setPayModalOpen(false); refresh(); }}
        />
      )}

      {poDetail && <PODetailDrawer po={poDetail} onClose={() => setPoDetail(null)} />}
    </>
  );
};

const RecordPaymentModal: React.FC<{ supplier: Supplier; onClose: () => void; onRecorded: () => void }> = ({ supplier, onClose, onRecorded }) => {
  const [amount, setAmount] = useState<number>(supplier.payableBalance);
  const [method, setMethod] = useState('cash');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const idempotencyKeyRef = useRef<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) { setError('Enter an amount greater than zero.'); return; }
    if (amount > supplier.payableBalance) { setError(`Amount cannot exceed the outstanding balance (${currency(supplier.payableBalance)}).`); return; }
    setError('');
    setSaving(true);
    try {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = generateIdempotencyKey();
      }
      await supplierApi.recordSupplierPayment(
        supplier._id,
        { amount, method, reference: reference || undefined, note: note || undefined },
        idempotencyKeyRef.current,
      );
      idempotencyKeyRef.current = null;
      toast.success('Payment recorded');
      onRecorded();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not record payment.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Record Payment — ${supplier.name}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Record Payment</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        <p className="text-xs text-slate-500">Outstanding balance: <span className="font-semibold text-slate-700">{currency(supplier.payableBalance)}</span></p>
        <FormField label="Amount" required>
          <Input type="number" min={0.01} max={supplier.payableBalance} step={0.01} required value={amount} onChange={(e) => { idempotencyKeyRef.current = null; setAmount(Number(e.target.value)); }} />
        </FormField>
        <FormField label="Payment Method" required>
          <Select value={method} onChange={(e) => { idempotencyKeyRef.current = null; setMethod(e.target.value); }}>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="cheque">Cheque</option>
            <option value="online">Online Transfer</option>
            <option value="bank_transfer">Bank Transfer</option>
          </Select>
        </FormField>
        {method !== 'cash' && (
          <FormField label="Reference / Transaction ID">
            <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Cheque no / UTR / transaction id" />
          </FormField>
        )}
        <FormField label="Note">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional notes about this payment…" />
        </FormField>
      </form>
    </Modal>
  );
};

export default SupplierDetailDrawer;
