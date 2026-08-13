import { useSearchParams } from 'react-router-dom';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Truck, Wallet, Upload, Gauge, Download } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { SupplierStatus, SUPPLIER_STATUS_LABELS, type Supplier } from '@/shared/types';
import * as supplierApi from '../api/supplier.api';
import type { VendorPerformanceRow } from '../api/supplier.api';
import { SupplierFormDrawer } from './SupplierFormDrawer';
import { SupplierDetailDrawer } from './SupplierDetailDrawer';
import { QueuedImportModal } from '@/shared/components/QueuedImportModal';
import { QueuedExportModal } from '@/shared/components/QueuedExportModal';
import { SUPPLIER_IMPORT_FIELDS } from '../components/supplierImportFields';

type Tab = 'all' | 'payables' | 'performance';

const scoreTone = (score: number | null): 'emerald' | 'amber' | 'rose' | 'slate' => {
  if (score === null) return 'slate';
  if (score >= 80) return 'emerald';
  if (score >= 50) return 'amber';
  return 'rose';
};
const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export const Suppliers: React.FC = () => {
  const [tab, setTab] = useState<Tab>('all');
  // Seeded from ?q= so a global-search hit lands on the record rather than
  // an unfiltered list — this app has no detail routes, only list pages.
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<SupplierStatus | ''>('');
  const [page, setPage] = useState(1);
  const [formSupplier, setFormSupplier] = useState<Supplier | null | undefined>(undefined);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['suppliers', search, statusFilter, page],
    queryFn: () => supplierApi.listSuppliers({ search: search || undefined, status: statusFilter || undefined, page, limit: 20 }),
    enabled: tab === 'all',
  });

  const { data: payables, isLoading: payablesLoading } = useQuery({
    queryKey: ['supplier-payables'],
    queryFn: () => supplierApi.listPayables(),
    enabled: tab === 'payables',
  });

  const { data: performance, isLoading: performanceLoading } = useQuery({
    queryKey: ['supplier-performance'],
    queryFn: () => supplierApi.getVendorPerformance(),
    enabled: tab === 'performance',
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
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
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
        subtitle="Supplier master, purchase history, payments, and payables tracking"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" icon={Download} onClick={() => setExportOpen(true)}>Export</Button>
            <Button variant="secondary" icon={Upload} onClick={() => setImportOpen(true)}>Bulk Import</Button>
            <Button icon={Plus} onClick={() => setFormSupplier(null)}>Add Supplier</Button>
          </div>
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
        {([['all', 'All Suppliers', Truck], ['payables', 'Payables', Wallet], ['performance', 'Performance', Gauge]] as const).map(([key, label, Icon]) => (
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
          <div className="flex items-center gap-2 flex-wrap">
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name, brand, or GSTIN…" className="max-w-xs" />
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => { setStatusFilter(''); setPage(1); }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${statusFilter === '' ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500 bg-white'}`}
              >
                All
              </button>
              {Object.values(SupplierStatus).map((s) => (
                <button
                  key={s}
                  onClick={() => { setStatusFilter(s); setPage(1); }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${statusFilter === s ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500 bg-white'}`}
                >
                  {SUPPLIER_STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>
          <DataTable
            columns={columns}
            data={data?.docs ?? []}
            rowKey={(s) => s._id}
            loading={isLoading}
            emptyTitle="No suppliers yet"
            emptyMessage="Add your first supplier to start creating purchase orders."
            onRowClick={(s) => setDetailId(s._id)}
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
                    <tr key={s._id} className="hover:bg-slate-50/60 cursor-pointer" onClick={() => setDetailId(s._id)}>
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

      {tab === 'performance' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 max-w-2xl">
            FR-6.6: computed from the actual purchasing audit trail — on-time delivery compares each PO's expected
            date to when goods were actually received; price consistency is a 0-100 score derived from how much a
            supplier's price for the same medicine has varied across purchases; return rate is purchase returns ÷
            total purchase orders.
          </p>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Supplier', 'Total POs', 'On-Time Delivery', 'Price Consistency', 'Return Rate'].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {performanceLoading ? (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                  ) : !performance || performance.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-10"><EmptyState title="No suppliers yet" message="Performance metrics appear once purchase orders and goods receipts exist." /></td></tr>
                  ) : (
                    performance.map((p: VendorPerformanceRow) => (
                      <tr key={p.supplierId} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">{p.name}</div>
                          <div className="text-[11px] text-slate-400">{p.supplierCode}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{p.totalPOs}</td>
                        <td className="px-4 py-3">
                          {p.onTimeDeliveryPct === null ? (
                            <span className="text-slate-400">No data</span>
                          ) : (
                            <Badge tone={scoreTone(p.onTimeDeliveryPct)}>{p.onTimeDeliveryPct}% ({p.deliveriesTracked} tracked)</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {p.priceConsistencyScore === null ? (
                            <span className="text-slate-400">No data</span>
                          ) : (
                            <Badge tone={scoreTone(p.priceConsistencyScore)}>{p.priceConsistencyScore} / 100 ({p.medicinesTracked} SKUs)</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={p.returnRatePct === 0 ? 'emerald' : p.returnRatePct < 10 ? 'amber' : 'rose'}>
                            {p.returnRatePct}% ({p.purchaseReturnCount})
                          </Badge>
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

      {formSupplier !== undefined && (
        <SupplierFormDrawer supplier={formSupplier} onClose={() => setFormSupplier(undefined)} onSaved={() => { setFormSupplier(undefined); refetch(); }} />
      )}

      {detailId && <SupplierDetailDrawer supplierId={detailId} onClose={() => setDetailId(null)} />}

      {exportOpen && (
        <QueuedExportModal
          api={supplierApi.supplierIo}
          title="Export Suppliers"
          entityNoun="suppliers"
          queryKey="supplier-export"
          params={{ search: search || undefined, status: statusFilter || undefined }}
          filterNotes={[
            ...(statusFilter ? [`Status: ${statusFilter}`] : []),
            ...(search ? [`Filtered by your current search: \u201C${search}\u201D`] : []),
          ]}
          onClose={() => setExportOpen(false)}
        />
      )}

      {importOpen && (
        <QueuedImportModal
          api={supplierApi.supplierIo}
          title="Bulk Import Suppliers"
          queryKey="supplier-bulk-upload"
          targetFields={SUPPLIER_IMPORT_FIELDS}
          matchingNote="Existing suppliers are matched on phone (or name where there is none) and left as they are, not duplicated."
          skippedNote="Skipped rows were missing a name, or repeated a phone number already present in the file."
          onClose={() => setImportOpen(false)}
          onImported={refetch}
        />
      )}
    </div>
  );
};

export default Suppliers;
