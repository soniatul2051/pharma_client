import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, ClipboardList, RotateCcw, ScanLine, Sparkles, Check, FileText, FileMinus } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { StatusBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { openBlobInNewTab } from '@/shared/ui/ExportMenu';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { Role, PurchaseOrderStatus, type PurchaseOrder } from '@/shared/types';
import * as purchaseOrderApi from '../api/purchaseOrder.api';
import { PurchaseOrderFormDrawer } from './PurchaseOrderFormDrawer';
import { PODetailDrawer } from './PODetailDrawer';
import { BillImportModal } from '../components/BillImportModal';

type Tab = 'all' | 'drafts' | 'returns';
const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const GENERATE_ROLES: string[] = [Role.OWNER, Role.SUPER_ADMIN, Role.ADMIN, Role.INVENTORY_MANAGER];
const APPROVE_ROLES: string[] = [Role.OWNER, Role.SUPER_ADMIN, Role.ADMIN];

export const PurchaseOrders: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const currentUser = useSessionStore((s) => s.currentUser);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('all');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [showBillImport, setShowBillImport] = useState(false);
  const [detail, setDetail] = useState<PurchaseOrder | null>(null);
  const [generating, setGenerating] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [printingReturnId, setPrintingReturnId] = useState<string | null>(null);
  const [debitNoteId, setDebitNoteId] = useState<string | null>(null);

  const canGenerate = currentUser ? GENERATE_ROLES.includes(currentUser.role) : false;
  const canApprove = currentUser ? APPROVE_ROLES.includes(currentUser.role) : false;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['purchase-orders', activeBranchId, page],
    queryFn: () => purchaseOrderApi.listPurchaseOrders({ branchId: activeBranchId ?? undefined, page, limit: 20 }),
    enabled: tab === 'all',
  });

  const { data: drafts, isLoading: draftsLoading } = useQuery({
    queryKey: ['purchase-order-drafts', activeBranchId],
    queryFn: () => purchaseOrderApi.listPurchaseOrders({ branchId: activeBranchId ?? undefined, status: PurchaseOrderStatus.DRAFT, limit: 50 }),
    enabled: tab === 'drafts',
  });

  const { data: returns, isLoading: returnsLoading } = useQuery({
    queryKey: ['purchase-returns', activeBranchId],
    queryFn: () => purchaseOrderApi.listPurchaseReturns({ branchId: activeBranchId ?? undefined }),
    enabled: tab === 'returns',
  });

  const handleGenerateDrafts = async () => {
    setGenerating(true);
    try {
      const result = await purchaseOrderApi.autoGeneratePOs(activeBranchId ?? undefined);
      if (result.draftsCreated > 0) {
        toast.success(`${result.draftsCreated} draft PO(s) generated for ${result.itemsIncluded} low-stock item(s) — pending Admin approval.`);
      } else {
        toast.success('No new reorder drafts needed right now.');
      }
      if (result.skippedNoSupplierHistory.length > 0) {
        toast.error(`${result.skippedNoSupplierHistory.length} low-stock item(s) skipped — no purchase history to infer a supplier from.`);
      }
      queryClient.invalidateQueries({ queryKey: ['purchase-order-drafts'] });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate reorder drafts.'));
    } finally {
      setGenerating(false);
    }
  };

  const handlePrintReturnChallan = async (id: string) => {
    setPrintingReturnId(id);
    try {
      const blob = await purchaseOrderApi.getReturnDispatchNote(id);
      openBlobInNewTab(blob);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate dispatch note.'));
    } finally {
      setPrintingReturnId(null);
    }
  };

  const handleDebitNote = async (id: string) => {
    setDebitNoteId(id);
    try {
      const blob = await purchaseOrderApi.getDebitNote(id);
      openBlobInNewTab(blob);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate debit note.'));
    } finally {
      setDebitNoteId(null);
    }
  };

  const handleApprove = async (id: string) => {
    setApprovingId(id);
    try {
      await purchaseOrderApi.approvePurchaseOrder(id);
      toast.success('Purchase order approved and marked as ordered');
      queryClient.invalidateQueries({ queryKey: ['purchase-order-drafts'] });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not approve this purchase order.'));
    } finally {
      setApprovingId(null);
    }
  };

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
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {canGenerate && (
              <Button variant="secondary" icon={Sparkles} onClick={handleGenerateDrafts} loading={generating}>
                Generate Reorder Drafts
              </Button>
            )}
            <Button variant="secondary" icon={ScanLine} onClick={() => setShowBillImport(true)}>Import from Bill</Button>
            <Button icon={Plus} onClick={() => setShowForm(true)}>New Purchase Order</Button>
          </div>
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto hide-scrollbar">
        {([['all', 'All Orders', ClipboardList], ['drafts', 'Pending Approval', Sparkles], ['returns', 'Purchase Returns', RotateCcw]] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors shrink-0 whitespace-nowrap ${
              tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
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

      {tab === 'drafts' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 max-w-2xl">
            FR-2.11: auto-drafted when a medicine's stock falls to/below its low-stock threshold, sourced from the
            supplier/price of that medicine's most recent purchase. These are never sent automatically — an Admin
            must approve each one before it becomes a real order.
          </p>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['PO Number', 'Supplier', 'Items', 'Total', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {draftsLoading ? (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                  ) : !drafts || drafts.docs.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-10"><EmptyState title="No drafts pending" message="Auto-generated reorder drafts awaiting approval will show up here." /></td></tr>
                  ) : (
                    drafts.docs.map((po) => (
                      <tr key={po._id} className="hover:bg-slate-50/60 cursor-pointer" onClick={() => setDetail(po)}>
                        <td className="px-4 py-3 font-semibold text-slate-700">{po.poNumber}</td>
                        <td className="px-4 py-3 text-slate-600">{refLabel(po.supplierId)}</td>
                        <td className="px-4 py-3 text-slate-600">{po.items.length}</td>
                        <td className="px-4 py-3 text-slate-600">{currency(po.totalAmount)}</td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          {canApprove && (
                            <Button size="sm" icon={Check} loading={approvingId === po._id} onClick={() => handleApprove(po._id)}>
                              Approve
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'returns' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Date', 'Supplier', 'Medicine', 'Batch', 'Qty', 'Reason', ''].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returnsLoading ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !returns || returns.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-10"><EmptyState title="No purchase returns" message="Returns to suppliers will show up here." /></td></tr>
                ) : (
                  returns.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 text-slate-600">{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{refLabel(r.supplierId)}</td>
                      <td className="px-4 py-3 text-slate-600">{refLabel(r.medicineId)}</td>
                      <td className="px-4 py-3 text-slate-500">{r.batchNo}</td>
                      <td className="px-4 py-3 text-slate-600">{r.quantity}</td>
                      <td className="px-4 py-3 text-slate-500">{r.reason}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <button
                            disabled={printingReturnId === r._id}
                            onClick={() => handlePrintReturnChallan(r._id)}
                            className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700 disabled:opacity-50"
                            title="Print delivery challan (goods movement)"
                          >
                            <FileText className="h-3.5 w-3.5" /> Challan
                          </button>
                          <button
                            disabled={debitNoteId === r._id}
                            onClick={() => handleDebitNote(r._id)}
                            className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                            title="Download GST debit note (taxable value + GST reversed)"
                          >
                            <FileMinus className="h-3.5 w-3.5" /> Debit Note
                          </button>
                        </div>
                      </td>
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
