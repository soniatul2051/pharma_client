import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Users, Receipt, Eye, Pencil } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { RowActionsMenu } from '@/shared/ui/RowActionsMenu';
import type { Customer } from '@/shared/types';
import * as customerApi from '../api/customer.api';
import { CustomerFormDrawer } from './CustomerFormDrawer';
import { CustomerLedgerDrawer } from './CustomerLedgerDrawer';

type Tab = 'all' | 'dues';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export const Customers: React.FC = () => {
  const [tab, setTab] = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [formCustomer, setFormCustomer] = useState<Customer | null | undefined>(undefined);
  const [ledgerFor, setLedgerFor] = useState<Customer | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['customers', search, page],
    queryFn: () => customerApi.listCustomers({ search: search || undefined, page, limit: 20 }),
    enabled: tab === 'all',
  });

  const { data: dues, isLoading: duesLoading } = useQuery({
    queryKey: ['customers-pending-dues'],
    queryFn: () => customerApi.getPendingDues('amount'),
    enabled: tab === 'dues',
  });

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
      header: '',
      render: (c) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setLedgerFor(c)}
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
          <button
            onClick={() => setLedgerFor(c)}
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
    <div className="space-y-5">
      <PageHeader
        title="Customers"
        subtitle="Customer master, running ledger, and pending dues"
        actions={
          <Button icon={Plus} onClick={() => setFormCustomer(null)}>
            Add Customer
          </Button>
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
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
        <>
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search by name, phone, email…"
          />
          <DataTable
            columns={columns}
            data={data?.docs ?? []}
            rowKey={(c) => c._id}
            loading={isLoading}
            emptyTitle="No customers yet"
            emptyMessage="Add your first customer to start building their ledger."
            onRowClick={(c) => setLedgerFor(c)}
          />
          {data && (
            <Pagination
              currentPage={data.currentPage}
              totalPages={data.totalPages}
              total={data.total}
              pageLimit={data.pageLimit}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      {tab === 'dues' && (
        <DataTable
          columns={duesColumns}
          data={dues ?? []}
          rowKey={(c) => c._id}
          loading={duesLoading}
          emptyTitle="No dues"
          emptyMessage="No customers currently owe anything."
          onRowClick={(c) => setLedgerFor(c)}
        />
      )}

      {formCustomer !== undefined && (
        <CustomerFormDrawer
          customer={formCustomer}
          onClose={() => setFormCustomer(undefined)}
          onSaved={() => {
            setFormCustomer(undefined);
            refetch();
          }}
        />
      )}

      {ledgerFor && <CustomerLedgerDrawer customer={ledgerFor} onClose={() => setLedgerFor(null)} />}
    </div>
  );
};

export default Customers;
