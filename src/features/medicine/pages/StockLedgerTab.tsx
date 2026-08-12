import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownCircle, ArrowUpCircle, Filter, X } from 'lucide-react';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Badge, type BadgeTone } from '@/shared/ui/Badge';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { StockAdjustmentType, type StockLedgerEntry } from '@/shared/types';
import * as medicineApi from '../api/medicine.api';

// Ledger entries written before balance/cost tracking was added have no
// balanceBefore/balanceAfter/unitCost/totalCost on their (old) documents —
// guard every numeric read here rather than assuming the new fields exist.
const currency = (n: number | undefined) => `₹${(n ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const TYPE_META: Record<StockAdjustmentType, { label: string; tone: BadgeTone }> = {
  [StockAdjustmentType.OPENING_STOCK]: { label: 'Opening Stock', tone: 'slate' },
  [StockAdjustmentType.PURCHASE_RECEIPT]: { label: 'Purchase Receipt', tone: 'emerald' },
  [StockAdjustmentType.PURCHASE_RETURN]: { label: 'Purchase Return', tone: 'sky' },
  [StockAdjustmentType.SALE_DEDUCTION]: { label: 'Sale', tone: 'rose' },
  [StockAdjustmentType.SALE_RETURN]: { label: 'Sale Return', tone: 'amber' },
  [StockAdjustmentType.EXPIRED_SALE_OVERRIDE]: { label: 'Expired Sale Override', tone: 'rose' },
  [StockAdjustmentType.STOCK_TRANSFER_OUT]: { label: 'Transfer Out', tone: 'purple' },
  [StockAdjustmentType.STOCK_TRANSFER_IN]: { label: 'Transfer In', tone: 'purple' },
  [StockAdjustmentType.DAMAGE]: { label: 'Damage', tone: 'rose' },
  [StockAdjustmentType.BREAKAGE]: { label: 'Breakage', tone: 'rose' },
  [StockAdjustmentType.EXPIRY_WRITE_OFF]: { label: 'Expiry Write-off', tone: 'rose' },
  [StockAdjustmentType.THEFT]: { label: 'Theft', tone: 'rose' },
  [StockAdjustmentType.RECOUNT]: { label: 'Recount', tone: 'indigo' },
};

const ALL_TYPES = Object.values(StockAdjustmentType);

/** Business-wide (or medicine-scoped, via `medicineId`) stock movement feed —
 *  reads the unified StockAdjustment ledger so every purchase receipt, sale,
 *  return, transfer, and manual adjustment shows up chronologically with a
 *  running per-batch balance. Mirrors CRMSWEB's inventory Transactions Ledger. */
export const StockLedgerTab: React.FC<{ medicineId?: string; compact?: boolean }> = ({ medicineId, compact }) => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<StockAdjustmentType[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const limit = compact ? 10 : 20;

  const params = useMemo(
    () => ({
      medicineId,
      branchId: activeBranchId ?? undefined,
      type: typeFilter.length ? typeFilter.join(',') : undefined,
      from: from || undefined,
      to: to || undefined,
      search: search.trim() || undefined,
      page,
      limit,
    }),
    [medicineId, activeBranchId, typeFilter, from, to, search, page, limit],
  );

  const { data, isLoading } = useQuery({
    queryKey: ['stock-ledger', params],
    queryFn: () => medicineApi.listStockLedger(params),
  });

  function toggleType(t: StockAdjustmentType) {
    setTypeFilter((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
    setPage(1);
  }

  const hasFilters = typeFilter.length > 0 || !!from || !!to || !!search;

  const columns: Column<StockLedgerEntry>[] = [
    {
      key: 'date',
      header: 'Date',
      render: (r) => (
        <span className="text-xs text-slate-500 whitespace-nowrap">
          {new Date(r.date).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (r) => <Badge tone={TYPE_META[r.type]?.tone ?? 'slate'}>{TYPE_META[r.type]?.label ?? r.type}</Badge>,
    },
    {
      key: 'direction',
      header: '',
      render: (r) =>
        r.direction === 'IN' ? (
          <ArrowDownCircle className="h-4 w-4 text-emerald-500" />
        ) : (
          <ArrowUpCircle className="h-4 w-4 text-rose-500" />
        ),
    },
    ...(medicineId
      ? []
      : [
          {
            key: 'medicine',
            header: 'Medicine',
            render: (r: StockLedgerEntry) => (
              <div>
                <div className="font-semibold text-slate-800 text-sm">{r.medicine?.name ?? '—'}</div>
                <div className="text-[11px] text-slate-400">{r.batch?.batchNo}</div>
              </div>
            ),
          } as Column<StockLedgerEntry>,
        ]),
    ...(medicineId
      ? [
          {
            key: 'batch',
            header: 'Batch',
            render: (r: StockLedgerEntry) => <span className="text-slate-600 text-sm">{r.batch?.batchNo ?? '—'}</span>,
          } as Column<StockLedgerEntry>,
        ]
      : []),
    {
      key: 'quantity',
      header: 'Qty',
      align: 'right',
      render: (r) => (
        <span className={`font-semibold text-sm ${r.direction === 'IN' ? 'text-emerald-600' : 'text-rose-600'}`}>
          {r.direction === 'IN' ? '+' : '−'}
          {r.quantity} {r.medicine?.unit}
        </span>
      ),
    },
    {
      key: 'balance',
      header: 'Balance',
      render: (r) => (
        <span className="text-xs whitespace-nowrap">
          <span className="text-slate-400">{r.balanceBefore ?? '—'}</span>
          <span className="mx-1 text-slate-300">→</span>
          <span className="font-semibold text-slate-700">{r.balanceAfter ?? '—'}</span>
        </span>
      ),
    },
    {
      key: 'totalCost',
      header: 'Value',
      align: 'right',
      render: (r) => <span className="text-sm text-slate-600">{currency(r.totalCost)}</span>,
    },
    {
      key: 'source',
      header: 'Source',
      render: (r) => (
        <div className="text-[11px] text-slate-500">
          <div className="font-medium">{r.referenceModel ?? 'Manual'}</div>
          <div className="text-slate-400 line-clamp-1">{r.reason}</div>
        </div>
      ),
    },
    {
      key: 'performedBy',
      header: 'By',
      render: (r) => <span className="text-xs text-slate-500">{r.performedBy?.name ?? '—'}</span>,
    },
  ];

  return (
    <div className="space-y-3">
      {!compact && (
        <div className="flex items-center gap-2 flex-wrap">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search medicine or batch no…" className="max-w-xs" />
          <input
            type="date"
            value={from}
            onChange={(e) => { setFrom(e.target.value); setPage(1); }}
            className="h-[38px] text-sm border border-slate-200 rounded-xl px-2.5 bg-white"
          />
          <span className="text-xs text-slate-400">→</span>
          <input
            type="date"
            value={to}
            onChange={(e) => { setTo(e.target.value); setPage(1); }}
            className="h-[38px] text-sm border border-slate-200 rounded-xl px-2.5 bg-white"
          />
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border ${
              showFilters ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            Types
            {typeFilter.length > 0 && (
              <span className="bg-indigo-600 text-white text-[10px] font-bold rounded-full px-1.5">{typeFilter.length}</span>
            )}
          </button>
          {hasFilters && (
            <button
              onClick={() => { setTypeFilter([]); setFrom(''); setTo(''); setSearch(''); setPage(1); }}
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs border border-slate-200 text-slate-500 hover:text-slate-700 bg-white"
            >
              <X className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
      )}

      {!compact && showFilters && (
        <div className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 flex flex-wrap gap-1.5">
          {ALL_TYPES.map((t) => {
            const active = typeFilter.includes(t);
            const meta = TYPE_META[t];
            return (
              <button
                key={t}
                onClick={() => toggleType(t)}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${
                  active ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500 bg-slate-50'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      )}

      <DataTable
        columns={columns}
        data={data?.docs ?? []}
        rowKey={(r) => r._id}
        loading={isLoading}
        emptyTitle="No stock movements yet"
        emptyMessage="Purchases, sales, returns, transfers and manual adjustments will appear here."
      />

      {!compact && data && (
        <Pagination currentPage={data.currentPage} totalPages={data.totalPages} total={data.total} pageLimit={data.pageLimit} onPageChange={setPage} />
      )}
    </div>
  );
};

export default StockLedgerTab;
