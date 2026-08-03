import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Truck, Wallet } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import type { Supplier } from '@/shared/types';
import * as supplierApi from '../api/supplier.api';
import { SupplierFormDrawer } from './SupplierFormDrawer';

type Tab = 'all' | 'payables';
const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export const Suppliers: React.FC = () => {
  const [tab, setTab] = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [formSupplier, setFormSupplier] = useState<Supplier | null | undefined>(undefined);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['suppliers', search, page],
    queryFn: () => supplierApi.listSuppliers({ search: search || undefined, page, limit: 20 }),
    enabled: tab === 'all',
  });

  const { data: payables, isLoading: payablesLoading } = useQuery({
    queryKey: ['supplier-payables'],
    queryFn: () => supplierApi.listPayables(),
    enabled: tab === 'payables',
  });

  const columns: Column<Supplier>[] = [
    {
      key: 'name',
      header: 'Supplier',
      render: (s) => (
        <div>
          <div className="font-semibold text-slate-800">{s.name}</div>
          <div className="text-[11px] text-slate-400">{s.supplierId} · {s.phone || '—'}</div>
        </div>
      ),
    },
    { key: 'gstin', header: 'GSTIN', render: (s) => s.gstin || '—' },
    { key: 'terms', header: 'Payment Terms', render: (s) => `${s.paymentTermsDays} days` },
    { key: 'rating', header: 'Rating', render: (s) => `${s.ratingScore.toFixed(1)} / 5` },
    {
      key: 'payable',
      header: 'Payable',
      render: (s) => (s.payableBalance > 0 ? <Badge tone="amber">{currency(s.payableBalance)}</Badge> : '—'),
    },
    { key: 'status', header: 'Status', render: (s) => <Badge tone={s.isActive ? 'emerald' : 'slate'}>{s.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      key: 'actions',
      header: '',
      render: (s) => (
        <button onClick={(e) => { e.stopPropagation(); setFormSupplier(s); }} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
          Edit
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Suppliers"
        subtitle="Supplier master and payables tracking"
        actions={<Button icon={Plus} onClick={() => setFormSupplier(null)}>Add Supplier</Button>}
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
        {([['all', 'All Suppliers', Truck], ['payables', 'Payables', Wallet]] as const).map(([key, label, Icon]) => (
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
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name or GSTIN…" />
          <DataTable
            columns={columns}
            data={data?.docs ?? []}
            rowKey={(s) => s._id}
            loading={isLoading}
            emptyTitle="No suppliers yet"
            emptyMessage="Add your first supplier to start creating purchase orders."
          />
          {data && <Pagination currentPage={data.currentPage} totalPages={data.totalPages} total={data.total} pageLimit={data.pageLimit} onPageChange={setPage} />}
        </>
      )}

      {tab === 'payables' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Supplier', 'Phone', 'Payable Balance'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payablesLoading ? (
                  <tr><td colSpan={3} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !payables || payables.length === 0 ? (
                  <tr><td colSpan={3} className="px-4 py-10 text-center text-xs text-slate-400">No outstanding payables.</td></tr>
                ) : (
                  payables.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{s.name}</div>
                        <div className="text-[11px] text-slate-400">{s.supplierId}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{s.phone || '—'}</td>
                      <td className="px-4 py-3"><Badge tone="amber">{currency(s.payableBalance)}</Badge></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formSupplier !== undefined && (
        <SupplierFormDrawer supplier={formSupplier} onClose={() => setFormSupplier(undefined)} onSaved={() => { setFormSupplier(undefined); refetch(); }} />
      )}
    </div>
  );
};

export default Suppliers;
