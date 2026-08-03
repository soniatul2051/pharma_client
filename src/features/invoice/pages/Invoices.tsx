import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { StatusBadge } from '@/shared/ui/Badge';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Invoice } from '@/shared/types';
import * as invoiceApi from '../api/invoice.api';
import { InvoiceDetailDrawer } from './InvoiceDetailDrawer';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const Invoices: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<Invoice | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', activeBranchId, page],
    queryFn: () => invoiceApi.listInvoices({ branchId: activeBranchId ?? undefined, page, limit: 20 }),
  });

  const columns: Column<Invoice>[] = [
    {
      key: 'invNo',
      header: 'Invoice',
      render: (i) => (
        <div>
          <div className="font-semibold text-slate-800">{i.invNo}</div>
          <div className="text-[11px] text-slate-400">{new Date(i.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
        </div>
      ),
    },
    { key: 'items', header: 'Items', render: (i) => i.items.length },
    { key: 'total', header: 'Grand Total', render: (i) => currency(i.grandTotal) },
    { key: 'paid', header: 'Paid', render: (i) => currency(i.paidAmount) },
    { key: 'due', header: 'Due', render: (i) => (i.dueAmount > 0 ? <span className="text-rose-600 font-semibold">{currency(i.dueAmount)}</span> : '—') },
    { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Invoices" subtitle="All completed sales for the active branch" />

      <DataTable
        columns={columns}
        data={data?.docs ?? []}
        rowKey={(i) => i._id}
        loading={isLoading}
        emptyTitle="No invoices yet"
        emptyMessage="Completed sales from Billing (POS) will show up here."
        onRowClick={(i) => setDetail(i)}
      />
      {data && (
        <Pagination currentPage={data.currentPage} totalPages={data.totalPages} total={data.total} pageLimit={data.pageLimit} onPageChange={setPage} />
      )}

      {detail && <InvoiceDetailDrawer invoice={detail} onClose={() => setDetail(null)} />}
    </div>
  );
};

export default Invoices;
