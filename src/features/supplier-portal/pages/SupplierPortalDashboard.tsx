import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Truck, ClipboardList, FileUp, Wallet, LogOut, Paperclip } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { FormField, Input, Textarea } from '@/shared/ui/Field';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import * as supplierPortalApi from '../api/supplierPortal.api';
import type { SupplierPortalPO } from '../api/supplierPortal.api';
import { clearStoredSupplierToken, supplierPortalErrorMessage } from '../api/supplierPortalClient';
import { useSupplierPortalStore } from '../store/supplierPortalStore';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
type Tab = 'orders' | 'invoices' | 'payments';

export const SupplierPortalDashboard: React.FC = () => {
  const queryClient = useQueryClient();
  const supplierUser = useSupplierPortalStore((s) => s.supplierUser);
  const setSupplierUser = useSupplierPortalStore((s) => s.setSupplierUser);
  const [tab, setTab] = useState<Tab>('orders');
  const [submitFor, setSubmitFor] = useState<SupplierPortalPO | null>(null);

  const { data: profile } = useQuery({ queryKey: ['supplier-portal-profile'], queryFn: supplierPortalApi.getProfile });

  const { data: orders, isLoading: ordersLoading } = useQuery({
    queryKey: ['supplier-portal-orders'],
    queryFn: () => supplierPortalApi.listMyPurchaseOrders({ limit: 50 }),
    enabled: tab === 'orders',
  });

  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ['supplier-portal-invoices'],
    queryFn: supplierPortalApi.listMyInvoices,
    enabled: tab === 'invoices',
  });

  const { data: payments, isLoading: paymentsLoading } = useQuery({
    queryKey: ['supplier-portal-payments'],
    queryFn: supplierPortalApi.listMyPayments,
    enabled: tab === 'payments',
  });

  const handleLogout = () => {
    clearStoredSupplierToken();
    setSupplierUser(null);
  };

  const invoiceStatusTone = (status: string) => (status === 'acknowledged' ? 'emerald' : status === 'disputed' ? 'rose' : 'amber');

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      <header className="bg-white border-b border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 shrink-0 rounded-xl bg-indigo-600 text-white flex items-center justify-center"><Truck className="h-4.5 w-4.5" /></div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-800 truncate">{profile?.name ?? supplierUser?.name}</div>
            <div className="text-[11px] text-slate-400 truncate">Supplier Portal · {supplierUser?.email}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {profile && (
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Outstanding Balance</div>
              <div className={`text-sm font-bold ${profile.payableBalance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{currency(profile.payableBalance)}</div>
            </div>
          )}
          <Button variant="secondary" size="sm" icon={LogOut} onClick={handleLogout}>Logout</Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200">
          {([
            ['orders', 'Purchase Orders', ClipboardList],
            ['invoices', 'My Invoices', FileUp],
            ['payments', 'Payment History', Wallet],
          ] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {tab === 'orders' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['PO Number', 'Order Date', 'Expected', 'Items', 'Total', 'Status', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ordersLoading ? (
                    <tr><td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                  ) : !orders || orders.docs.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-10"><EmptyState title="No purchase orders" message="Orders this pharmacy raises with you will appear here." /></td></tr>
                  ) : (
                    orders.docs.map((po) => (
                      <tr key={po._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-semibold text-slate-700">{po.poNumber}</td>
                        <td className="px-4 py-3 text-slate-600">{new Date(po.orderDate).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3 text-slate-600">{po.expectedDate ? new Date(po.expectedDate).toLocaleDateString('en-IN') : '—'}</td>
                        <td className="px-4 py-3 text-slate-600">{po.items.length}</td>
                        <td className="px-4 py-3 text-slate-600">{currency(po.totalAmount)}</td>
                        <td className="px-4 py-3"><StatusBadge status={po.status} /></td>
                        <td className="px-4 py-3">
                          {(po.status === 'ordered' || po.status === 'partially_received' || po.status === 'received') && (
                            <button onClick={() => setSubmitFor(po)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                              Submit Invoice
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'invoices' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Invoice No', 'PO', 'Amount', 'Submitted', 'Status', 'File'].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoicesLoading ? (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                  ) : !invoices || invoices.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-10"><EmptyState title="No invoices submitted" message="Submit an invoice against any of your purchase orders." /></td></tr>
                  ) : (
                    invoices.map((inv) => (
                      <tr key={inv._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-semibold text-slate-700">{inv.invoiceNumber}</td>
                        <td className="px-4 py-3 text-slate-600">{typeof inv.purchaseOrderId === 'object' ? inv.purchaseOrderId.poNumber : '—'}</td>
                        <td className="px-4 py-3 text-slate-600">{currency(inv.amount)}</td>
                        <td className="px-4 py-3 text-slate-500">{new Date(inv.createdAt).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3"><Badge tone={invoiceStatusTone(inv.status)}>{inv.status}</Badge></td>
                        <td className="px-4 py-3">
                          {inv.fileUrl ? (
                            <a href={inv.fileUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-700">
                              <Paperclip className="h-3.5 w-3.5" />
                            </a>
                          ) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'payments' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Date', 'Amount', 'Method', 'Reference'].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paymentsLoading ? (
                    <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                  ) : !payments || payments.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-10"><EmptyState title="No payments yet" message="Payments this pharmacy records against your account will appear here." /></td></tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 text-slate-600">{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3 font-semibold text-slate-700">{currency(p.amount)}</td>
                        <td className="px-4 py-3"><Badge tone="slate">{p.method}</Badge></td>
                        <td className="px-4 py-3 text-slate-500">{p.reference || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {submitFor && (
        <SubmitInvoiceModal
          po={submitFor}
          onClose={() => setSubmitFor(null)}
          onSubmitted={() => {
            setSubmitFor(null);
            queryClient.invalidateQueries({ queryKey: ['supplier-portal-invoices'] });
          }}
        />
      )}
    </div>
  );
};

const SubmitInvoiceModal: React.FC<{ po: SupplierPortalPO; onClose: () => void; onSubmitted: () => void }> = ({ po, onClose, onSubmitted }) => {
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [amount, setAmount] = useState(po.totalAmount);
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!invoiceNumber.trim()) { setError('Enter your invoice number.'); return; }
    if (amount <= 0) { setError('Enter a valid amount.'); return; }
    setError('');
    setSaving(true);
    try {
      await supplierPortalApi.submitInvoice({ purchaseOrderId: po._id, invoiceNumber, amount, notes: notes || undefined, file: file ?? undefined });
      onSubmitted();
    } catch (err) {
      setError(supplierPortalErrorMessage(err, 'Could not submit invoice.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Submit Invoice — ${po.poNumber}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Submit Invoice</Button>
        </>
      }
    >
      <div className="space-y-3.5">
        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        <FormField label="Your Invoice Number" required>
          <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="e.g. INV-2026-0417" />
        </FormField>
        <FormField label="Amount" required>
          <Input type="number" min={0.01} step={0.01} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </FormField>
        <FormField label="Attach Invoice File (optional)">
          <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </FormField>
        <FormField label="Notes">
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional — delivery note number, etc." />
        </FormField>
      </div>
    </Modal>
  );
};

export default SupplierPortalDashboard;
