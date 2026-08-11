import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { StatusBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Rfq } from '@/shared/types';
import * as rfqApi from '../api/rfq.api';
import { RFQFormDrawer } from './RFQFormDrawer';
import { RFQDetailDrawer } from './RFQDetailDrawer';

export const RFQs: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['rfqs', activeBranchId, page],
    queryFn: () => rfqApi.listRfqs({ branchId: activeBranchId ?? undefined, page, limit: 20 }),
  });

  const columns: Column<Rfq>[] = [
    {
      key: 'rfqNumber',
      header: 'RFQ',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-800">{r.rfqNumber}</div>
          <div className="text-[11px] text-slate-400">{new Date(r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
        </div>
      ),
    },
    { key: 'items', header: 'Items', render: (r) => r.items.length },
    { key: 'suppliers', header: 'Suppliers', render: (r) => r.supplierIds.length },
    { key: 'responses', header: 'Responses', render: (r) => `${r.responses.length} / ${r.supplierIds.length}` },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Request for Quotation (RFQ)"
        subtitle="Compare quotes from multiple suppliers before committing to a purchase order"
        actions={<Button icon={Plus} onClick={() => setShowForm(true)}>New RFQ</Button>}
      />

      <DataTable
        columns={columns}
        data={data?.docs ?? []}
        rowKey={(r) => r._id}
        loading={isLoading}
        emptyTitle="No RFQs yet"
        emptyMessage="Create an RFQ to request quotes from multiple suppliers for the same item list."
        onRowClick={(r) => setDetailId(r._id)}
      />
      {data && <Pagination currentPage={data.currentPage} totalPages={data.totalPages} total={data.total} pageLimit={data.pageLimit} onPageChange={setPage} />}

      {showForm && <RFQFormDrawer onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); refetch(); }} />}
      {detailId && <RFQDetailDrawer rfqId={detailId} onClose={() => setDetailId(null)} onConverted={refetch} />}
    </div>
  );
};

export default RFQs;
