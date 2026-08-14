import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownCircle, ArrowUpCircle, Filter, X } from 'lucide-react';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Badge, type BadgeTone } from '@/shared/ui/Badge';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { StockAdjustmentType, type StockLedgerEntry } from '@/shared/types';
import { usePersistedPageSize } from '@/shared/lib/usePersistedPageSize';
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
  // Compact (inside BatchesDrawer) keeps a fixed short page — it is a preview,
  // not a browsable ledger, so it gets no pager and no rows-per-page select.
  // The hook runs unconditionally (hook order must be stable), but compact mode
  // ignores it: the drawer preview is a fixed short list with no rows-per-page
  // control, and it shouldn't inherit a 100-row preference set on the full
  // ledger page.
  const [persistedPageSize, setPageSize] = usePersistedPageSize('stock-ledger');
  const pageSize = compact ? 10 : persistedPageSize;
  const limit = pageSize;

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

  const dateInput = 'h-[34px] text-sm rounded-lg px-2.5 border outline-none';
  const dateStyle = { background: 'var(--subtle)', borderColor: 'var(--border)', color: 'var(--body)' };

  const toolbar = compact ? undefined : (
    <>
      <div className="w-full sm:w-64 shrink-0">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search medicine or batch no…" />
      </div>

      <input type="date" value={from} max={to || undefined}
        onChange={(e) => { setFrom(e.target.value); setPage(1); }} className={dateInput} style={dateStyle} />
      <span className="text-xs" style={{ color: 'var(--faint)' }}>→</span>
      <input type="date" value={to} min={from || undefined}
        onChange={(e) => { setTo(e.target.value); setPage(1); }} className={dateInput} style={dateStyle} />

      <button
        type="button"
        onClick={() => setShowFilters((v) => !v)}
        className="flex items-center gap-1.5 px-3 h-[34px] rounded-lg text-xs font-semibold border transition-colors"
        style={{
          background: showFilters ? 'var(--indigo-active)' : 'var(--subtle)',
          borderColor: showFilters ? 'var(--indigo-border)' : 'var(--border)',
          color: showFilters ? 'var(--indigo-text)' : 'var(--muted-text)',
        }}
      >
        <Filter className="h-3.5 w-3.5" />
        Types
        {typeFilter.length > 0 && (
          <span className="text-[10px] font-bold rounded-full px-1.5" style={{ background: 'var(--indigo-600)', color: '#fff' }}>
            {typeFilter.length}
          </span>
        )}
      </button>

      {hasFilters && (
        <button
          type="button"
          onClick={() => { setTypeFilter([]); setFrom(''); setTo(''); setSearch(''); setPage(1); }}
          className="flex items-center gap-1 px-3 h-[34px] rounded-lg text-xs border transition-colors"
          style={{ background: 'var(--subtle)', borderColor: 'var(--border)', color: 'var(--muted-text)' }}
        >
          <X className="h-3 w-3" /> Clear
        </button>
      )}

      {/* Full-width so the chips wrap onto their own line inside the toolbar
          rather than forcing a second card above the table. */}
      {showFilters && (
        <div className="w-full flex flex-wrap gap-1.5 pt-1">
          {ALL_TYPES.map((t) => {
            const active = typeFilter.includes(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => toggleType(t)}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors"
                style={{
                  background: active ? 'var(--indigo-active)' : 'var(--subtle)',
                  borderColor: active ? 'var(--indigo-border)' : 'var(--border)',
                  color: active ? 'var(--indigo-text)' : 'var(--muted-text)',
                }}
              >
                {TYPE_META[t].label}
              </button>
            );
          })}
        </div>
      )}
      
    </>
  );

  // Full mode fills whatever height the tab gives it and scrolls the rows
  // internally; compact sits in a drawer and keeps its natural height.
  return compact ? (
    <DataTable
      columns={columns}
      data={data?.docs ?? []}
      rowKey={(r) => r._id}
      loading={isLoading}
      emptyTitle="No stock movements yet"
      emptyMessage="Purchases, sales, returns, transfers and manual adjustments will appear here."
    />
  ) : (
    <DataTable
      className="h-full min-h-0"
      columns={columns}
      data={data?.docs ?? []}
      rowKey={(r) => r._id}
      loading={isLoading}
      emptyTitle="No stock movements yet"
      emptyMessage="Purchases, sales, returns, transfers and manual adjustments will appear here."
      toolbar={toolbar}
      totalItems={data?.total ?? 0}
      currentPage={page}
      pageSize={pageSize}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
    />
  );
};

export default StockLedgerTab;
