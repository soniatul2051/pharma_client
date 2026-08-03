import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Users, Receipt } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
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
        <button
          onClick={(e) => {
            e.stopPropagation();
            setFormCustomer(c);
          }}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Edit
        </button>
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
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Customer', 'Phone', 'Outstanding Due', 'Total Orders'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {duesLoading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !dues || dues.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">No customers currently owe anything.</td></tr>
                ) : (
                  dues.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/60 cursor-pointer" onClick={() => setLedgerFor(c)}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{c.name}</div>
                        <div className="text-[11px] text-slate-400">{c.customerId}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{c.phone}</td>
                      <td className="px-4 py-3"><Badge tone="rose">{currency(c.outstandingDue)}</Badge></td>
                      <td className="px-4 py-3 text-slate-600">{c.totalOrders}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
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
