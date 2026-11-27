import { useSearchParams } from 'react-router-dom';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Truck, Wallet, Upload, Gauge, Download } from 'lucide-react';
// import { PageHeader } from '@/shared/ui/PageHeader';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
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
import { usePersistedPageSize } from '@/shared/lib/usePersistedPageSize';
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
  const [pageSize, setPageSize] = usePersistedPageSize('suppliers');
  const [formSupplier, setFormSupplier] = useState<Supplier | null | undefined>(undefined);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['suppliers', search, statusFilter, page, pageSize],
    queryFn: () => supplierApi.listSuppliers({ search: search || undefined, status: statusFilter || undefined, page, limit: pageSize }),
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

  // Actions live in each tab's toolbar rather than the page header, so they
  // stay with the table they act on.
  const actions = (
    <div className="ml-auto flex items-center gap-2">
      <Button variant="secondary" size="sm" icon={Download} onClick={() => setExportOpen(true)}>Export</Button>
      <Button variant="secondary" size="sm" icon={Upload} onClick={() => setImportOpen(true)}>Bulk Import</Button>
      <Button size="sm" icon={Plus} onClick={() => setFormSupplier(null)}>Add Supplier</Button>
    </div>
  );

  return (
    // Fills the viewport instead of growing past it: the tab strip stays put
    // and each tab's table scrolls internally, so the page never scrolls.
    <div className="h-full flex flex-col gap-2 min-h-0">
      {/* <PageHeader
        title="Suppliers"
        subtitle="Supplier master, purchase history, payments, and payables tracking"
      /> */}

      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 shrink-0">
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
        <DataTable
          className="flex-1 min-h-0"
          columns={columns}
          data={data?.docs ?? []}
          rowKey={(s) => s._id}
          loading={isLoading}
          emptyTitle="No suppliers yet"
          emptyMessage="Add your first supplier to start creating purchase orders."
          onRowClick={(s) => setDetailId(s._id)}
          toolbar={
            <>
              <div className="w-full sm:w-72 shrink-0">
                <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name, brand, or GSTIN…" />
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => { setStatusFilter(''); setPage(1); }}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors"
                  style={{
                    background: statusFilter === '' ? 'var(--indigo-active)' : 'var(--subtle)',
                    borderColor: statusFilter === '' ? 'var(--indigo-border)' : 'var(--border)',
                    color: statusFilter === '' ? 'var(--indigo-text)' : 'var(--muted-text)',
                  }}
                >
                  All
                </button>
                {Object.values(SupplierStatus).map((st) => {
                  const active = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => { setStatusFilter(st); setPage(1); }}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors"
                      style={{
                        background: active ? 'var(--indigo-active)' : 'var(--subtle)',
                        borderColor: active ? 'var(--indigo-border)' : 'var(--border)',
                        color: active ? 'var(--indigo-text)' : 'var(--muted-text)',
                      }}
                    >
                      {SUPPLIER_STATUS_LABELS[st]}
                    </button>
                  );
                })}
              </div>
              {actions}
            </>
          }
          // Built-in footer replaces the standalone <Pagination /> and brings
          // the rows-per-page select with it.
          totalItems={data?.total ?? 0}
          currentPage={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}

      {tab === 'payables' && (
        // flex-1/min-h-0 so a long list scrolls inside the card rather than
        // overflowing the viewport-height page it now sits in.
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex-1 min-h-0 flex flex-col">
          <div className="overflow-auto flex-1 min-h-0">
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
        <div className="flex-1 min-h-0 flex flex-col gap-3">
          <p className="text-xs text-slate-500 max-w-2xl shrink-0">
            FR-6.6: computed from the actual purchasing audit trail — on-time delivery compares each PO's expected
            date to when goods were actually received; price consistency is a 0-100 score derived from how much a
            supplier's price for the same medicine has varied across purchases; return rate is purchase returns ÷
            total purchase orders.
          </p>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex-1 min-h-0 flex flex-col">
            <div className="overflow-auto flex-1 min-h-0">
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
