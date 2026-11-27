import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, ShoppingBag, MapPin, X, Trash2, Briefcase } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refId, refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { OnlineOrderStatus, VisitType, type OnlineOrder, type Customer, type Medicine } from '@/shared/types';
import * as customerApi from '@/features/customer/api/customer.api';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as userApi from '@/features/user/api/user.api';
import * as storeApi from '../api/onlineStore.api';
import { SfaAdvancedPanel } from './SfaAdvancedPanel';

type Tab = 'orders' | 'sfa' | 'sfa-pro';
const ORDER_STATUS_FLOW: OnlineOrderStatus[] = [
  OnlineOrderStatus.PLACED,
  OnlineOrderStatus.PACKED,
  OnlineOrderStatus.OUT_FOR_DELIVERY,
  OnlineOrderStatus.DELIVERED,
];

export const OnlineStoreAndSFA: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('orders');
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const { data: orders, isLoading } = useQuery({
    queryKey: ['online-orders'],
    queryFn: () => storeApi.listOrders(),
    enabled: tab === 'orders',
  });

  // FR-4.9: delivery-partner assignment picks from staff users on the business.
  const { data: staffUsers } = useQuery({ queryKey: ['users'], queryFn: userApi.listUsers, enabled: tab === 'orders' });
  const [assigningId, setAssigningId] = useState<string | null>(null);

  const advanceStatus = async (order: OnlineOrder) => {
    const idx = ORDER_STATUS_FLOW.indexOf(order.status);
    const next = ORDER_STATUS_FLOW[idx + 1];
    if (!next) return;
    setUpdatingId(order._id);
    try {
      await storeApi.updateOrderStatus(order._id, next);
      toast.success(`Order marked ${next.replace('_', ' ')}`);
      queryClient.invalidateQueries({ queryKey: ['online-orders'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update order status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAssignDeliveryPartner = async (order: OnlineOrder, deliveryPartnerId: string) => {
    if (!deliveryPartnerId) return;
    setAssigningId(order._id);
    try {
      await storeApi.assignDeliveryPartner(order._id, deliveryPartnerId);
      toast.success('Delivery partner assigned');
      queryClient.invalidateQueries({ queryKey: ['online-orders'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not assign delivery partner.'));
    } finally {
      setAssigningId(null);
    }
  };

  const columns: Column<OnlineOrder>[] = [
    { key: 'customer', header: 'Customer', render: (o) => <div className="font-semibold text-slate-800">{refLabel(o.customerId)}</div> },
    { key: 'items', header: 'Items', render: (o) => o.items.length },
    { key: 'source', header: 'Source', render: (o) => <Badge tone="slate">{o.source}</Badge> },
    { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      key: 'delivery',
      header: 'Delivery Partner',
      render: (o) =>
        o.deliveryAddress ? (
          <select
            value={o.deliveryPartnerId ? refId(o.deliveryPartnerId) : ''}
            onChange={(e) => { e.stopPropagation(); handleAssignDeliveryPartner(o, e.target.value); }}
            onClick={(e) => e.stopPropagation()}
            disabled={assigningId === o._id}
            className="text-xs rounded-lg border border-slate-200 py-1 px-1.5 text-slate-600 disabled:opacity-50"
          >
            <option value="">Unassigned</option>
            {staffUsers?.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
        ) : (
          <span className="text-[11px] text-slate-400">— pickup —</span>
        ),
    },
    {
      key: 'actions',
      header: '',
      render: (o) => {
        const idx = ORDER_STATUS_FLOW.indexOf(o.status);
        const next = ORDER_STATUS_FLOW[idx + 1];
        return next ? (
          <button disabled={updatingId === o._id} onClick={(e) => { e.stopPropagation(); advanceStatus(o); }} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50">
            Mark {next.replace('_', ' ')}
          </button>
        ) : null;
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Online Store & SFA"
        subtitle="Customer online orders and field-rep visit logging"
        actions={tab === 'orders' ? <Button icon={Plus} onClick={() => setShowOrderForm(true)}>New Order</Button> : undefined}
      />

      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200">
        {([['orders', 'Orders', ShoppingBag], ['sfa', 'Field Visits', MapPin], ['sfa-pro', 'SFA Management', Briefcase]] as const).map(([key, label, Icon]) => (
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
        <DataTable columns={columns} data={orders ?? []} rowKey={(o) => o._id} loading={isLoading} emptyTitle="No online orders" emptyMessage="Orders placed online or captured via SFA will show up here." />
      )}

      {tab === 'sfa' && <SfaVisitsPanel />}

      {tab === 'sfa-pro' && <SfaAdvancedPanel />}

      {showOrderForm && activeBranchId && (
        <NewOrderDrawer
          branchId={activeBranchId}
          onClose={() => setShowOrderForm(false)}
          onSaved={() => { setShowOrderForm(false); queryClient.invalidateQueries({ queryKey: ['online-orders'] }); }}
        />
      )}
    </div>
  );
};

const NewOrderDrawer: React.FC<{ branchId: string; onClose: () => void; onSaved: () => void }> = ({ branchId, onClose, onSaved }) => {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [medSearch, setMedSearch] = useState('');
  const [items, setItems] = useState<{ medicine: Medicine; quantity: number }[]>([]);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { data: custResults } = useQuery({
    queryKey: ['order-customer-search', customerSearch],
    queryFn: () => customerApi.listCustomers({ search: customerSearch, limit: 8 }),
    enabled: customerSearch.trim().length >= 2,
  });
  const { data: medResults } = useQuery({
    queryKey: ['order-medicine-search', medSearch],
    queryFn: () => medicineApi.listMedicines({ search: medSearch, limit: 8 }),
    enabled: medSearch.trim().length >= 2,
  });

  const handleSubmit = async () => {
    if (!customer) { setError('Select a customer.'); return; }
    if (items.length === 0) { setError('Add at least one item.'); return; }
    setError('');
    setSaving(true);
    try {
      await storeApi.createOrder({
        branchId,
        customerId: customer._id,
        items: items.map((i) => ({ medicineId: i.medicine._id, quantity: i.quantity })),
        deliveryAddress: deliveryAddress || undefined,
      });
      toast.success('Order placed');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not place order.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div onClick={onClose} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" />
      <div className="relative w-full max-w-xl bg-white h-full shadow-2xl flex flex-col">
        <div className="flex justify-between items-start gap-4 px-6 py-4 border-b border-slate-200 shrink-0">
          <h2 className="text-lg font-bold text-slate-800">New Online Order</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
          <FormField label="Customer" required>
            {customer ? (
              <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3">
                <span className="text-sm font-semibold text-slate-800">{customer.name}</span>
                <button onClick={() => setCustomer(null)} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
              </div>
            ) : (
              <div className="relative">
                <Input value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} placeholder="Search by name or phone…" />
                {custResults && custResults.docs.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                    {custResults.docs.map((c) => (
                      <button key={c._id} onClick={() => { setCustomer(c); setCustomerSearch(''); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                        <div className="text-sm font-semibold text-slate-800">{c.name}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </FormField>

          <FormField label="Add Item">
            <div className="relative">
              <Input value={medSearch} onChange={(e) => setMedSearch(e.target.value)} placeholder="Search medicine…" />
              {medResults && medResults.docs.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                  {medResults.docs.map((m) => (
                    <button key={m._id} onClick={() => { setItems((prev) => [...prev, { medicine: m, quantity: 1 }]); setMedSearch(''); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                      <div className="text-sm font-semibold text-slate-800">{m.name}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </FormField>

          {items.length > 0 && (
            <div className="bg-slate-50 rounded-xl p-3 space-y-2">
              {items.map((it, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-700">{it.medicine.name}</span>
                  <div className="flex items-center gap-2">
                    <Input type="number" min={1} value={it.quantity} onChange={(e) => setItems((prev) => prev.map((p, idx) => idx === i ? { ...p, quantity: Number(e.target.value) } : p))} className="w-16 py-1! px-2! text-xs" />
                    <button onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <FormField label="Delivery Address">
            <Textarea value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} />
          </FormField>
        </div>
        <div className="shrink-0 px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Place Order</Button>
        </div>
      </div>
    </div>
  );
};

const SfaVisitsPanel: React.FC = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [visitType, setVisitType] = useState<VisitType>(VisitType.DOCTOR);
  const [contactName, setContactName] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: visits, isLoading } = useQuery({ queryKey: ['sfa-visits'], queryFn: storeApi.listSfaVisits });

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await storeApi.logSfaVisit({ visitType, contactName, notes: notes || undefined });
      toast.success('Visit logged');
      setShowForm(false);
      setContactName('');
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['sfa-visits'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not log visit.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" icon={Plus} onClick={() => setShowForm((v) => !v)}>{showForm ? 'Cancel' : 'Log Visit'}</Button>
      </div>
      {showForm && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Visit Type" required>
              <Select value={visitType} onChange={(e) => setVisitType(e.target.value as VisitType)}>
                <option value={VisitType.DOCTOR}>Doctor</option>
                <option value={VisitType.RETAILER}>Retailer</option>
              </Select>
            </FormField>
            <FormField label="Contact Name" required>
              <Input required value={contactName} onChange={(e) => setContactName(e.target.value)} />
            </FormField>
          </div>
          <FormField label="Notes"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></FormField>
          <Button size="sm" onClick={handleSubmit} loading={saving} disabled={!contactName}>Log Visit</Button>
        </div>
      )}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Date', 'Type', 'Contact', 'Notes'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
              ) : !visits || visits.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-10"><EmptyState icon={MapPin} title="No visits logged" message="Field-rep visit logs will show up here." /></td></tr>
              ) : (
                visits.map((v) => (
                  <tr key={v._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 text-slate-600">{new Date(v.visitedAt).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3"><Badge tone="slate">{v.visitType}</Badge></td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{v.contactName}</td>
                    <td className="px-4 py-3 text-slate-500">{v.notes || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default OnlineStoreAndSFA;
