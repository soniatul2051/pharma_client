import { useSearchParams } from 'react-router-dom';
import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Users, Receipt, Eye, Pencil, Trash2, Download, Upload, MessageCircle, UserCheck, UserX, Wallet, HandCoins, FilterX, BellRing } from 'lucide-react';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { RowActionsMenu } from '@/shared/ui/RowActionsMenu';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { Customer } from '@/shared/types';
import * as customerApi from '../api/customer.api';
import * as notificationApi from '@/features/notifications/api/notification.api';
import { CustomerFormDrawer } from './CustomerFormDrawer';
import { CustomerDetailDrawer } from './CustomerDetailDrawer';
import { QueuedImportModal } from '@/shared/components/QueuedImportModal';
import { QueuedExportModal } from '@/shared/components/QueuedExportModal';
import { usePersistedPageSize } from '@/shared/lib/usePersistedPageSize';
import { CUSTOMER_IMPORT_FIELDS } from './customerImportFields';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { buildUpiReminderLine } from '@/shared/lib/upi';
import type { Business } from '@/shared/types';

type Tab = 'all' | 'dues';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

// FR-8.6: adds a UPI pay link for the due when the business has a UPI ID.
const whatsappReminderLink = (customer: Customer, business: Business | null) => {
  const phone = (customer.whatsappNumber || customer.phone).replace(/\D/g, '');
  const shopName = business?.businessName;
  const upiLine = buildUpiReminderLine({
    upiId: business?.bankDetails?.upiId,
    payeeName: shopName || 'Pharmacy',
    amount: customer.outstandingDue,
    note: shopName ? `Dues - ${shopName}` : 'Dues',
  });
  const message = [
    `Hi ${customer.name},`,
    `This is a friendly reminder${shopName ? ` from ${shopName}` : ''} that you have an outstanding due of ₹${customer.outstandingDue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}.`,
    `Please settle it at your earliest convenience.`,
    upiLine,
    'Thank you!',
  ]
    .filter(Boolean)
    .join(' ');
  const base = /Android|iPhone|iPad/i.test(navigator.userAgent) ? 'https://api.whatsapp.com/send' : 'https://web.whatsapp.com/send';
  const params = new URLSearchParams({ text: message });
  if (phone) params.set('phone', phone);
  return `${base}?${params.toString()}`;
};

export const Customers: React.FC = () => {
  const business = useSessionStore((st) => st.business);
  const [tab, setTab] = useState<Tab>('all');
  // Seeded from ?q= so a global-search hit lands on the record rather than
  // an unfiltered list — this app has no detail routes, only list pages.
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePersistedPageSize('customers');
  const [formCustomer, setFormCustomer] = useState<Customer | null | undefined>(undefined);
  const [detailFor, setDetailFor] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selected, setSelected] = useState<Customer[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [remindOpen, setRemindOpen] = useState(false);
  const [reminding, setReminding] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    // pageSize is part of the key — changing rows-per-page must refetch, not
    // re-slice a cached page of a different size.
    queryKey: ['customers', search, page, pageSize],
    queryFn: () => customerApi.listCustomers({ search: search || undefined, page, limit: pageSize }),
    enabled: tab === 'all',
  });

  const { data: dues, isLoading: duesLoading } = useQuery({
    queryKey: ['customers-pending-dues'],
    queryFn: () => customerApi.getPendingDues('amount'),
    enabled: tab === 'dues',
  });

  const { data: stats } = useQuery({
    queryKey: ['customers-stats'],
    queryFn: customerApi.getCustomerStats,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['customers'] });
    queryClient.invalidateQueries({ queryKey: ['customers-pending-dues'] });
    queryClient.invalidateQueries({ queryKey: ['customers-stats'] });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await customerApi.deleteCustomer(deleteTarget._id);
      toast.success('Customer deactivated.');
      setDeleteTarget(null);
      invalidateAll();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not deactivate customer.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    setBulkDeleting(true);
    try {
      const res = await customerApi.bulkDeleteCustomers(selected.map((c) => c._id));
      toast.success(`${res.deactivated} customer(s) deactivated.`);
      setSelected([]);
      invalidateAll();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Bulk deactivation failed.'));
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleSendReminders = async () => {
    setReminding(true);
    try {
      const res = await notificationApi.sendPaymentDueReminders();
      toast.success(`Payment-due reminders dispatched to ${res.customersNotified} customer(s).`);
      setRemindOpen(false);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not send reminders.'));
    } finally {
      setReminding(false);
    }
  };

  const columns: Column<Customer>[] = [
    {
      key: 'name',
      header: 'Customer',
      render: (c) => (
        <div>
          <div className="font-semibold text-slate-800">{c.name}</div>
          <div className="text-[11px] text-slate-400">{c.phone} · {c.customerId}</div>
        </div>
      ),
    },
    { key: 'email', header: 'Email', render: (c) => c.email || '—' },
    { key: 'orders', header: 'Orders', render: (c) => c.totalOrders },
    { key: 'spent', header: 'Total Spent', render: (c) => currency(c.totalSpent) },
    {
      key: 'due',
      header: 'Outstanding',
      render: (c) => (c.outstandingDue > 0 ? <Badge tone="rose">{currency(c.outstandingDue)}</Badge> : <span className="text-slate-400">—</span>),
    },
    { key: 'loyalty', header: 'Loyalty', render: (c) => c.loyaltyPoints },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <Badge tone={c.isActive ? 'emerald' : 'slate'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (c) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setDetailFor(c)}
            title="View"
            className="p-1.5 rounded-md border transition hover:opacity-85"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--body)' }}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <RowActionsMenu
            actions={[
              { label: 'Edit', icon: <Pencil className="w-3.5 h-3.5" />, onClick: () => setFormCustomer(c) },
              { label: 'Deactivate', icon: <Trash2 className="w-3.5 h-3.5" />, onClick: () => setDeleteTarget(c), variant: 'danger' },
            ]}
          />
        </div>
      ),
    },
  ];

  const duesColumns: Column<Customer>[] = [
    {
      key: 'name',
      header: 'Customer',
      render: (c) => (
        <div>
          <div className="font-semibold text-slate-800">{c.name}</div>
          <div className="text-[11px] text-slate-400">{c.customerId}</div>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone', render: (c) => c.phone },
    {
      key: 'due',
      header: 'Outstanding Due',
      render: (c) => <Badge tone="rose">{currency(c.outstandingDue)}</Badge>,
    },
    { key: 'orders', header: 'Total Orders', render: (c) => c.totalOrders },
    {
      key: 'actions',
      header: '',
      render: (c) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <a
            href={whatsappReminderLink(c, business)}
            target="_blank"
            rel="noreferrer"
            title="Send WhatsApp reminder"
            className="p-1.5 rounded-md border border-emerald-200 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 transition"
          >
            <MessageCircle className="w-3.5 h-3.5" />
          </a>
          <button
            onClick={() => setDetailFor(c)}
            title="View"
            className="p-1.5 rounded-md border transition hover:opacity-85"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--body)' }}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <RowActionsMenu
            actions={[
              { label: 'Edit', icon: <Pencil className="w-3.5 h-3.5" />, onClick: () => setFormCustomer(c) },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    // Fills the viewport instead of growing past it: stats and tabs stay put
    // and the table body scrolls internally, so the page itself never scrolls.
    <div className="h-full flex flex-col gap-5 min-h-0">
      {/* Actions moved into the table toolbar; the header keeps the title. */}
      {/* <PageHeader
        title="Customers"
        subtitle="Customer master, running ledger, and pending dues"
      /> */}

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 shrink-0">
          {[
            { label: 'Total', value: stats.total, icon: Users, tone: 'text-slate-600 bg-slate-100' },
            { label: 'Active', value: stats.active, icon: UserCheck, tone: 'text-emerald-600 bg-emerald-50' },
            { label: 'Inactive', value: stats.inactive, icon: UserX, tone: 'text-slate-400 bg-slate-100' },
            { label: 'Receivable', value: currency(stats.receivable), icon: Wallet, tone: 'text-rose-600 bg-rose-50' },
            { label: 'Payable', value: currency(stats.payable), icon: HandCoins, tone: 'text-amber-600 bg-amber-50' },
          ].map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center gap-3">
              <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-extrabold text-slate-800 leading-none truncate">{value}</p>
                <p className="text-[10px] text-slate-400 mt-1">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-1.5 border-b border-slate-200 shrink-0">
        {([
          ['all', 'All Customers', Users],
          ['dues', 'Pending Dues', Receipt],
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

      {tab === 'all' && (
        <DataTable
          className="flex-1 min-h-0"
          columns={columns}
          data={data?.docs ?? []}
          rowKey={(c) => c._id}
          loading={isLoading}
          emptyTitle="No customers yet"
          emptyMessage="Add your first customer to start building their ledger."
          onRowClick={(c) => setDetailFor(c)}
          selectable
          onSelectionChange={setSelected}
          // Search on the left, record actions on the right. Bounded width
          // rather than flex-1 — ml-auto on the action group is what holds the
          // split, so the search stays beside the controls that filter it.
          toolbar={
            <>
              <div className="w-full sm:w-72 shrink-0">
                <SearchInput
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Search by name, phone, email…"
                />
              </div>
              {search && (
                <Button variant="secondary" size="sm" icon={FilterX} onClick={() => { setSearch(''); setPage(1); }}>
                  Clear
                </Button>
              )}
              {selected.length > 0 && (
                <Button variant="danger" size="sm" icon={Trash2} onClick={handleBulkDelete} loading={bulkDeleting}>
                  Deactivate {selected.length}
                </Button>
              )}
              <div className="ml-auto flex items-center gap-2">
                <Button variant="secondary" size="sm" icon={Upload} onClick={() => setImportOpen(true)}>Import</Button>
                <Button variant="secondary" size="sm" icon={Download} onClick={() => setExportOpen(true)}>Export</Button>
                <Button size="sm" icon={Plus} onClick={() => setFormCustomer(null)}>Add Customer</Button>
              </div>
            </>
          }
          // Built-in footer: passing onPageSizeChange is what surfaces the
          // rows-per-page select. It resets to page 1 on change itself.
          totalItems={data?.total ?? 0}
          currentPage={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}

      {tab === 'dues' && (
        <DataTable
          className="flex-1 min-h-0"
          columns={duesColumns}
          data={dues ?? []}
          rowKey={(c) => c._id}
          loading={duesLoading}
          emptyTitle="No dues"
          emptyMessage="No customers currently owe anything."
          onRowClick={(c) => setDetailFor(c)}
          // The actions moved off the page header, so this tab carries the ones
          // that still make sense here — a dues list is a report, not a place
          // to bulk-import.
          toolbar={
            <>
              <span className="text-xs" style={{ color: 'var(--muted-text)' }}>
                {dues ? `${dues.length} customer${dues.length === 1 ? '' : 's'} with an outstanding balance` : ''}
              </span>
              <div className="ml-auto flex items-center gap-2">
                <Button variant="secondary" size="sm" icon={BellRing} disabled={!dues || dues.length === 0} onClick={() => setRemindOpen(true)}>Send Reminders</Button>
                <Button variant="secondary" size="sm" icon={Download} onClick={() => setExportOpen(true)}>Export</Button>
                <Button size="sm" icon={Plus} onClick={() => setFormCustomer(null)}>Add Customer</Button>
              </div>
            </>
          }
        />
      )}

      {formCustomer !== undefined && (
        <CustomerFormDrawer
          customer={formCustomer}
          onClose={() => setFormCustomer(undefined)}
          onSaved={() => {
            setFormCustomer(undefined);
            invalidateAll();
          }}
        />
      )}

      {detailFor && (
        <CustomerDetailDrawer
          customer={detailFor}
          onClose={() => setDetailFor(null)}
          onEdit={(c) => { setDetailFor(null); setFormCustomer(c); }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Deactivate Customer?"
          message={`"${deleteTarget.name}" will be hidden from the active customer list but their history is kept.`}
          confirmLabel="Deactivate"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {remindOpen && (
        <ConfirmDialog
          title="Send payment-due reminders?"
          message={`An SMS payment-due reminder will be sent to ${dues?.length ?? 0} customer(s) with an outstanding balance.`}
          confirmLabel="Send Reminders"
          danger={false}
          loading={reminding}
          onConfirm={handleSendReminders}
          onCancel={() => setRemindOpen(false)}
        />
      )}

      {importOpen && (
        <QueuedImportModal
          api={customerApi.customerIo}
          title="Bulk Import Customers"
          queryKey="customer-bulk-upload"
          targetFields={CUSTOMER_IMPORT_FIELDS}
          matchingNote="Existing customers are matched on phone and updated, not duplicated."
          skippedNote="Skipped rows were missing a name or phone, or repeated a phone number already in the file."
          onClose={() => setImportOpen(false)}
          onImported={invalidateAll}
        />
      )}

      {exportOpen && (
        <QueuedExportModal
          api={customerApi.customerIo}
          title="Export Customers"
          entityNoun="customers"
          queryKey="customer-export"
          params={{ search: search || undefined, hasDues: tab === 'dues' || undefined }}
          filterNotes={[
            ...(tab === 'dues' ? ['Only customers with an outstanding due.'] : []),
            ...(search ? [`Filtered by your current search: \u201C${search}\u201D`] : []),
          ]}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
};

export default Customers;
