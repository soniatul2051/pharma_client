import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, ClipboardList, RotateCcw, ScanLine } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { StatusBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { refLabel } from '@/shared/lib/refs';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { PurchaseOrder } from '@/shared/types';
import * as purchaseOrderApi from '../api/purchaseOrder.api';
import { PurchaseOrderFormDrawer } from './PurchaseOrderFormDrawer';
import { PODetailDrawer } from './PODetailDrawer';
import { BillImportModal } from '../components/BillImportModal';

type Tab = 'all' | 'returns';
const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const PurchaseOrders: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [tab, setTab] = useState<Tab>('all');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [showBillImport, setShowBillImport] = useState(false);
  const [detail, setDetail] = useState<PurchaseOrder | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['purchase-orders', activeBranchId, page],
    queryFn: () => purchaseOrderApi.listPurchaseOrders({ branchId: activeBranchId ?? undefined, page, limit: 20 }),
    enabled: tab === 'all',
  });

  const { data: returns, isLoading: returnsLoading } = useQuery({
    queryKey: ['purchase-returns', activeBranchId],
    queryFn: () => purchaseOrderApi.listPurchaseReturns({ branchId: activeBranchId ?? undefined }),
    enabled: tab === 'returns',
  });

  const columns: Column<PurchaseOrder>[] = [
    {
      key: 'poNumber',
      header: 'PO Number',
      render: (po) => (
        <div>
          <div className="font-semibold text-slate-800">{po.poNumber}</div>
          <div className="text-[11px] text-slate-400">{new Date(po.orderDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
        </div>
      ),
    },
    { key: 'supplier', header: 'Supplier', render: (po) => refLabel(po.supplierId) },
    { key: 'items', header: 'Items', render: (po) => po.items.length },
    { key: 'total', header: 'Total', render: (po) => currency(po.totalAmount) },
    { key: 'status', header: 'Status', render: (po) => <StatusBadge status={po.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Purchase Orders"
        subtitle="Procurement, goods-received stock-in, and purchase returns"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" icon={ScanLine} onClick={() => setShowBillImport(true)}>Import from Bill</Button>
            <Button icon={Plus} onClick={() => setShowForm(true)}>New Purchase Order</Button>
          </div>
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
        {([['all', 'All Orders', ClipboardList], ['returns', 'Purchase Returns', RotateCcw]] as const).map(([key, label, Icon]) => (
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
          <DataTable
            columns={columns}
            data={data?.docs ?? []}
            rowKey={(po) => po._id}
            loading={isLoading}
            emptyTitle="No purchase orders yet"
            emptyMessage="Create a purchase order to start restocking from a supplier."
            onRowClick={(po) => setDetail(po)}
          />
          {data && <Pagination currentPage={data.currentPage} totalPages={data.totalPages} total={data.total} pageLimit={data.pageLimit} onPageChange={setPage} />}
        </>
      )}

      {tab === 'returns' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Date', 'Supplier', 'Medicine', 'Batch', 'Qty', 'Reason'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returnsLoading ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !returns || returns.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10"><EmptyState title="No purchase returns" message="Returns to suppliers will show up here." /></td></tr>
                ) : (
                  returns.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 text-slate-600">{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{refLabel(r.supplierId)}</td>
                      <td className="px-4 py-3 text-slate-600">{refLabel(r.medicineId)}</td>
                      <td className="px-4 py-3 text-slate-500">{r.batchNo}</td>
                      <td className="px-4 py-3 text-slate-600">{r.quantity}</td>
                      <td className="px-4 py-3 text-slate-500">{r.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && <PurchaseOrderFormDrawer onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); refetch(); }} />}
      {showBillImport && <BillImportModal onClose={() => setShowBillImport(false)} onImported={refetch} />}
      {detail && <PODetailDrawer po={detail} onClose={() => setDetail(null)} />}
    </div>
  );
};

export default PurchaseOrders;
