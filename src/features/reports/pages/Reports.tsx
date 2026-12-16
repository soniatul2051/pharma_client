import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  TrendingUp,
  TrendingDown,
  Receipt,
  ShoppingCart,
  Boxes,
  Flame,
  Snowflake,
  Building2,
  ArrowUpRight,
  FileText,
  Truck,
  Package,
  BarChart3,
  UserRoundCog,
  FileSpreadsheet,
  FileType,
  FileCode2,
  Download,
  PackageX,
} from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { KpiCard } from '@/shared/ui/KpiCard';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ExportMenu, downloadBlob, type ExportMenuOption } from '@/shared/ui/ExportMenu';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { EXPENSE_CATEGORY_LABELS, type ExpenseCategory } from '@/shared/types';
import { firstOfMonth, today, endOfDayISO } from '@/shared/lib/dates';
import * as reportApi from '../api/report.api';
import type { PLExportFormat } from '../api/report.api';
import * as branchApi from '@/features/branch/api/branch.api';

const PL_EXPORT_FORMATS: ExportMenuOption<PLExportFormat>[] = [
  { format: 'excel', label: 'Excel', icon: FileSpreadsheet },
  { format: 'csv', label: 'CSV', icon: FileText },
  { format: 'pdf', label: 'PDF', icon: FileType },
  { format: 'tally', label: 'Tally XML', icon: FileCode2 },
];

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

type Tab = 'pl' | 'sales' | 'purchases' | 'stock' | 'movers' | 'dead' | 'branches';

const TABS: { key: Tab; label: string; icon: typeof FileText }[] = [
  { key: 'pl', label: 'Profit & Loss', icon: FileText },
  { key: 'sales', label: 'Sales', icon: ShoppingCart },
  { key: 'purchases', label: 'Purchases', icon: Truck },
  { key: 'stock', label: 'Stock', icon: Package },
  { key: 'movers', label: 'Fast / Slow Movers', icon: BarChart3 },
  { key: 'dead', label: 'Dead Stock', icon: PackageX },
  { key: 'branches', label: 'Branch Performance', icon: Building2 },
];

const thClass = 'text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider';
const tdClass = 'px-4 py-3 text-slate-600';

function SimpleTable<T>({
  columns,
  rows,
  rowKey,
  emptyTitle,
  emptyMessage,
}: {
  columns: { header: string; render: (row: T) => React.ReactNode; align?: 'left' | 'right' }[];
  rows: T[];
  rowKey: (row: T, i: number) => string;
  emptyTitle: string;
  emptyMessage: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {columns.map((c) => (
                <th key={c.header} className={`${thClass} ${c.align === 'right' ? 'text-right' : ''}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10">
                  <EmptyState title={emptyTitle} message={emptyMessage} />
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr key={rowKey(row, i)} className="hover:bg-slate-50/60">
                  {columns.map((c) => (
                    <td key={c.header} className={`${tdClass} ${c.align === 'right' ? 'text-right' : ''}`}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const Reports: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [tab, setTab] = useState<Tab>('pl');
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());
  const [appliedRange, setAppliedRange] = useState({ from: firstOfMonth(), to: today() });
  const [branchFilter, setBranchFilter] = useState(activeBranchId ?? '');

  useEffect(() => {
    setBranchFilter(activeBranchId ?? '');
  }, [activeBranchId]);

  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: branchApi.listBranches });

  // Deliberately NOT falling back to activeBranchId here — the dropdown's own
  // "All branches" option (branchFilter === '') must mean all branches, not
  // silently narrow to the session's active branch while still showing "All
  // branches" as selected.
  const branchId = branchFilter || undefined;
  const rangeParams = { from: appliedRange.from, to: endOfDayISO(appliedRange.to) };

  const { data: pl, isLoading: plLoading } = useQuery({
    queryKey: ['profit-loss', activeBranchId, appliedRange],
    queryFn: () => reportApi.getProfitAndLoss({ branchId: activeBranchId ?? undefined, ...rangeParams }),
    enabled: tab === 'pl',
  });

  const { data: sales, isLoading: salesLoading } = useQuery({
    queryKey: ['sales-report', branchId, appliedRange],
    queryFn: () => reportApi.getSalesReport({ branchId, ...rangeParams }),
    enabled: tab === 'sales',
  });

  const { data: purchases, isLoading: purchasesLoading } = useQuery({
    queryKey: ['purchase-report', branchId, appliedRange],
    queryFn: () => reportApi.getPurchaseReport({ branchId, ...rangeParams }),
    enabled: tab === 'purchases',
  });

  const { data: stock, isLoading: stockLoading } = useQuery({
    queryKey: ['stock-report', branchId],
    queryFn: () => reportApi.getStockReport({ branchId }),
    enabled: tab === 'stock',
  });

  const { data: movers, isLoading: moversLoading } = useQuery({
    queryKey: ['movers-report', branchId, appliedRange],
    queryFn: () => reportApi.getMoversReport({ branchId, ...rangeParams }),
    enabled: tab === 'movers',
  });

  // Dead stock looks back a fixed number of days from today, not at the date range.
  const [deadDays, setDeadDays] = useState(90);
  const { data: dead, isLoading: deadLoading } = useQuery({
    queryKey: ['dead-stock-report', branchId, deadDays],
    queryFn: () => reportApi.getDeadStockReport({ branchId, days: deadDays }),
    enabled: tab === 'dead',
  });

  const { data: branchPerf, isLoading: branchPerfLoading } = useQuery({
    queryKey: ['branch-performance', appliedRange],
    queryFn: () => reportApi.getBranchPerformance(rangeParams),
    enabled: tab === 'branches',
  });

  const showsDateRange = tab !== 'stock' && tab !== 'dead';
  const showsBranchFilter = tab !== 'branches';

  const handleExportPL = async (format: PLExportFormat) => {
    const blob = await reportApi.exportProfitAndLoss({ branchId: activeBranchId ?? undefined, ...rangeParams }, format);
    downloadBlob(blob, `profit-and-loss.${format === 'excel' ? 'xlsx' : format === 'tally' ? 'xml' : format}`);
  };

  // Client-side CSV export for the non-P&L tabs (the P&L tab has its own
  // server-rendered Excel/CSV/PDF/Tally export). Builds the CSV straight from
  // the already-loaded report data — no extra request.
  const csvCell = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\n');
  const rangeSuffix = `${appliedRange.from}_to_${appliedRange.to}`;

  const buildTabCsv = (): { filename: string; csv: string } | null => {
    switch (tab) {
      case 'sales':
        return sales
          ? {
              filename: `sales-report-${rangeSuffix}.csv`,
              csv: toCsv([['Medicine', 'Qty Sold', 'Revenue'], ...sales.topMedicines.map((r) => [r.medicineName, r.qty, r.revenue])]),
            }
          : null;
      case 'purchases':
        return purchases
          ? {
              filename: `purchase-report-${rangeSuffix}.csv`,
              csv: toCsv([['Supplier', 'Purchase Orders', 'Amount'], ...purchases.bySupplier.map((r) => [r.supplierName, r.poCount, r.amount])]),
            }
          : null;
      case 'stock':
        return stock
          ? {
              filename: 'stock-report.csv',
              csv: toCsv([
                ['Category', 'SKUs', 'Units', 'Stock Value', 'Potential Revenue'],
                ...stock.byCategory.map((r) => [r.category, r.skuCount, r.units, r.stockValue, r.potentialRevenue]),
              ]),
            }
          : null;
      case 'movers':
        return movers
          ? {
              filename: `movers-report-${rangeSuffix}.csv`,
              csv: toCsv([
                ['Category', 'Medicine', 'Qty Sold', 'Current Stock'],
                ...movers.fastMovers.map((r) => ['Fast Mover', r.medicineName, r.qty, r.currentStock]),
                ...movers.slowMovers.map((r) => ['Slow Mover', r.medicineName, r.qty, r.currentStock]),
                ...movers.deadStock.map((r) => ['Dead Stock', r.medicineName, 0, r.currentStock]),
              ]),
            }
          : null;
      case 'dead':
        return dead
          ? {
              filename: `dead-stock-${dead.days}d.csv`,
              csv: toCsv([
                ['Medicine', 'Batch', 'Branch', 'Supplier', 'Qty', 'Value at Cost', 'Expiry', 'Last Sold', 'Idle Days'],
                ...dead.rows.map((r) => [
                  r.medicineName,
                  r.batchNo,
                  r.branchName,
                  r.supplierName ?? '',
                  r.quantity,
                  r.stockValue,
                  r.expiryDate.slice(0, 10),
                  r.lastSoldAt ? r.lastSoldAt.slice(0, 10) : 'Never',
                  r.idleDays,
                ]),
              ]),
            }
          : null;
      case 'branches':
        return branchPerf
          ? {
              filename: `branch-performance-${rangeSuffix}.csv`,
              csv: toCsv([
                ['Branch', 'Invoices', 'Avg Bill', 'Gross Profit', 'Revenue'],
                ...branchPerf.branches.map((r) => [r.branchName, r.invoices, r.avgBillValue, r.grossProfit, r.revenue]),
              ]),
            }
          : null;
      default:
        return null;
    }
  };

  const handleExportCsv = () => {
    const result = buildTabCsv();
    if (!result) return;
    downloadBlob(new Blob([result.csv], { type: 'text/csv;charset=utf-8;' }), result.filename);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        subtitle="Sales, purchases, stock and profitability — filterable by date and branch"
        actions={
          tab === 'pl' ? (
            <ExportMenu formats={PL_EXPORT_FORMATS} onExport={handleExportPL} />
          ) : (
            <Button variant="secondary" icon={Download} onClick={handleExportCsv} disabled={!buildTabCsv()}>
              Export CSV
            </Button>
          )
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200 flex-wrap">
        {TABS.map(({ key, label, icon: Icon }) => (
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

      {(showsDateRange || showsBranchFilter) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-end gap-3">
          {showsDateRange && (
            <>
              <FormField label="From">
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </FormField>
              <FormField label="To">
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </FormField>
              <Button size="sm" onClick={() => setAppliedRange({ from, to })}>
                Apply
              </Button>
            </>
          )}
          {showsBranchFilter && (
            <FormField label="Branch">
              <Select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
                <option value="">All branches</option>
                {(branches ?? []).map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
        </div>
      )}

      {tab === 'pl' &&
        (plLoading || !pl ? (
          <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard icon={IndianRupee} gradient value={currency(pl.revenue)} label="Revenue" sub={`${pl.invoiceCount} invoices`} />
              <KpiCard icon={TrendingUp} chipClass="bg-emerald-50 text-emerald-600" value={currency(pl.grossProfit)} label="Gross Profit" sub={`COGS ${currency(pl.cogs)}`} />
              <KpiCard icon={TrendingDown} chipClass="bg-rose-50 text-rose-600" value={currency(pl.totalExpenses)} label="Total Expenses" sub="For selected period" />
              <KpiCard icon={Receipt} chipClass={pl.netProfit >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'} value={currency(pl.netProfit)} label="Net Profit" sub="Gross profit − expenses" />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Expenses by Category</h3>
              {Object.keys(pl.expensesByCategory).length === 0 ? (
                <p className="text-xs text-slate-400">No expenses recorded in this period.</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(pl.expensesByCategory).map(([cat, amount]) => (
                    <div key={cat} className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">{EXPENSE_CATEGORY_LABELS[cat as ExpenseCategory] ?? cat}</span>
                      <span className="font-semibold text-slate-800">{currency(amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ))}

      {tab === 'sales' &&
        (salesLoading || !sales ? (
          <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard icon={IndianRupee} gradient value={currency(sales.summary.revenue)} label="Revenue" sub={`${sales.summary.invoiceCount} invoices`} />
              <KpiCard icon={ShoppingCart} chipClass="bg-indigo-50 text-indigo-600" value={String(sales.summary.qtySold)} label="Units Sold" sub="Across all bills" />
              <KpiCard icon={Receipt} chipClass="bg-purple-50 text-purple-600" value={currency(sales.summary.avgBillValue)} label="Avg. Bill Value" sub="Revenue ÷ invoices" />
              <KpiCard icon={TrendingUp} chipClass="bg-emerald-50 text-emerald-600" value={String(sales.byDay.length)} label="Active Days" sub="Days with at least one sale" />
            </div>

            {sales.byBranch.length > 1 && (
              <SimpleTable
                columns={[
                  { header: 'Branch', render: (r) => <span className="font-semibold text-slate-700">{r.branchName}</span> },
                  { header: 'Invoices', render: (r) => r.invoices },
                  { header: 'Revenue', render: (r) => currency(r.revenue), align: 'right' },
                ]}
                rows={sales.byBranch}
                rowKey={(r) => r.branchId}
                emptyTitle="No sales"
                emptyMessage="No sales recorded in this range."
              />
            )}

            <SimpleTable
              columns={[
                { header: 'Medicine', render: (r) => <span className="font-semibold text-slate-700">{r.medicineName}</span> },
                { header: 'Qty Sold', render: (r) => r.qty },
                { header: 'Revenue', render: (r) => currency(r.revenue), align: 'right' },
              ]}
              rows={sales.topMedicines}
              rowKey={(r) => r.medicineId}
              emptyTitle="No sales in this range"
              emptyMessage="Nothing sold for the selected date range and branch."
            />
          </>
        ))}

      {tab === 'purchases' &&
        (purchasesLoading || !purchases ? (
          <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <KpiCard icon={IndianRupee} gradient value={currency(purchases.summary.totalAmount)} label="Total Purchase Value" sub={`${purchases.summary.poCount} purchase orders`} />
              <KpiCard icon={Truck} chipClass="bg-indigo-50 text-indigo-600" value={String(purchases.bySupplier.length)} label="Suppliers Used" sub="In this period" />
            </div>

            <SimpleTable
              columns={[
                { header: 'Supplier', render: (r) => <span className="font-semibold text-slate-700">{r.supplierName}</span> },
                { header: 'Purchase Orders', render: (r) => r.poCount },
                { header: 'Amount', render: (r) => currency(r.amount), align: 'right' },
              ]}
              rows={purchases.bySupplier}
              rowKey={(r) => r.supplierId}
              emptyTitle="No purchases"
              emptyMessage="No purchase orders in this date range."
            />

            <SimpleTable
              columns={[
                { header: 'Medicine', render: (r) => <span className="font-semibold text-slate-700">{r.medicineName}</span> },
                { header: 'Qty Ordered', render: (r) => r.qty },
                { header: 'Amount', render: (r) => currency(r.amount), align: 'right' },
              ]}
              rows={purchases.byMedicine}
              rowKey={(r) => r.medicineId}
              emptyTitle="No purchases"
              emptyMessage="No purchase orders in this date range."
            />
          </>
        ))}

      {tab === 'stock' &&
        (stockLoading || !stock ? (
          <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <KpiCard icon={IndianRupee} gradient value={currency(stock.summary.totalStockValue)} label="Stock Value" sub={`${stock.summary.skuCount} SKUs on hand`} />
              <KpiCard icon={Boxes} chipClass="bg-indigo-50 text-indigo-600" value={String(stock.summary.totalUnits)} label="Total Units" sub={`Potential revenue ${currency(stock.summary.totalPotentialRevenue)}`} />
              <KpiCard icon={Package} chipClass="bg-amber-50 text-amber-600" value={String(stock.summary.lowStockCount)} label="Low Stock Items" sub={`${stock.summary.expiringCount} batches expiring soon`} />
            </div>

            <SimpleTable
              columns={[
                { header: 'Category', render: (r) => <span className="font-semibold text-slate-700">{r.category}</span> },
                { header: 'SKUs', render: (r) => r.skuCount },
                { header: 'Units', render: (r) => r.units },
                { header: 'Stock Value', render: (r) => currency(r.stockValue), align: 'right' },
              ]}
              rows={stock.byCategory}
              rowKey={(r) => r.category}
              emptyTitle="No stock"
              emptyMessage="No active stock found for this branch."
            />

            {stock.byBranch.length > 1 && (
              <SimpleTable
                columns={[
                  { header: 'Branch', render: (r) => <span className="font-semibold text-slate-700">{r.branchName}</span> },
                  { header: 'Units', render: (r) => r.units },
                  { header: 'Stock Value', render: (r) => currency(r.stockValue), align: 'right' },
                ]}
                rows={stock.byBranch}
                rowKey={(r) => r.branchId}
                emptyTitle="No stock"
                emptyMessage="No active stock found."
              />
            )}
          </>
        ))}

      {tab === 'movers' &&
        (moversLoading || !movers ? (
          <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <Flame className="h-3.5 w-3.5 text-rose-500" /> Fast Movers
                </h3>
                <SimpleTable
                  columns={[
                    { header: 'Medicine', render: (r) => <span className="font-semibold text-slate-700">{r.medicineName}</span> },
                    { header: 'Qty Sold', render: (r) => r.qty, align: 'right' },
                  ]}
                  rows={movers.fastMovers}
                  rowKey={(r) => r.medicineId}
                  emptyTitle="No sales"
                  emptyMessage="Nothing sold in this range yet."
                />
              </div>
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <Snowflake className="h-3.5 w-3.5 text-sky-500" /> Slow Movers
                </h3>
                <SimpleTable
                  columns={[
                    { header: 'Medicine', render: (r) => <span className="font-semibold text-slate-700">{r.medicineName}</span> },
                    { header: 'Qty Sold', render: (r) => r.qty, align: 'right' },
                  ]}
                  rows={movers.slowMovers}
                  rowKey={(r) => r.medicineId}
                  emptyTitle="No data"
                  emptyMessage="Not enough sales history for this range."
                />
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Not sold this period — see the Dead Stock tab for batch detail and value
              </h3>
              <SimpleTable
                columns={[
                  { header: 'Medicine', render: (r) => <span className="font-semibold text-slate-700">{r.medicineName}</span> },
                  { header: 'Current Stock', render: (r) => r.currentStock, align: 'right' },
                ]}
                rows={movers.deadStock}
                rowKey={(r) => r.medicineId}
                emptyTitle="Nothing dead-stocked"
                emptyMessage="Every medicine on hand sold at least once in this range."
              />
            </div>
          </>
        ))}

      {tab === 'dead' && (
        <>
          <div className="flex items-end gap-3 flex-wrap">
            <FormField label="No sales in the last">
              <Select value={String(deadDays)} onChange={(e) => setDeadDays(Number(e.target.value))} className="w-40">
                <option value="30">30 days</option>
                <option value="60">60 days</option>
                <option value="90">90 days</option>
                <option value="180">180 days</option>
                <option value="365">365 days</option>
              </Select>
            </FormField>
            <p className="text-xs text-slate-400 pb-2.5">
              Batches in stock for at least that long with no sale in that time. Return them, transfer them, or discount them.
            </p>
          </div>
          {deadLoading || !dead ? (
            <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <KpiCard icon={PackageX} chipClass="bg-rose-50 text-rose-600" value={String(dead.totals.batches)} label="Dead Batches" sub={`No sale in ${dead.days} days`} />
                <KpiCard icon={Boxes} chipClass="bg-slate-100 text-slate-600" value={dead.totals.quantity.toLocaleString('en-IN')} label="Units" sub="On hand" />
                <KpiCard icon={IndianRupee} chipClass="bg-amber-50 text-amber-600" value={currency(dead.totals.value)} label="Value at Cost" sub="Capital tied up" />
              </div>
              {dead.truncated && (
                <p className="text-xs text-amber-600">Showing the {dead.rows.length} most valuable batches; the totals above cover all of them.</p>
              )}
              <SimpleTable
                columns={[
                  {
                    header: 'Medicine',
                    render: (r) => (
                      <div>
                        <div className="font-semibold text-slate-700">{r.medicineName}</div>
                        <div className="text-[11px] text-slate-400">Batch {r.batchNo} · {r.branchName}</div>
                      </div>
                    ),
                  },
                  { header: 'Supplier', render: (r) => r.supplierName ?? '—' },
                  { header: 'Qty', render: (r) => r.quantity, align: 'right' },
                  { header: 'Value', render: (r) => currency(r.stockValue), align: 'right' },
                  {
                    header: 'Expiry',
                    render: (r) => (
                      <span className={r.daysToExpiry < 0 ? 'text-rose-600' : r.daysToExpiry <= 90 ? 'text-amber-600' : ''}>
                        {new Date(r.expiryDate).toLocaleDateString()}
                      </span>
                    ),
                  },
                  { header: 'Last Sold', render: (r) => (r.lastSoldAt ? new Date(r.lastSoldAt).toLocaleDateString() : 'Never') },
                  { header: 'Idle', render: (r) => `${r.idleDays} d`, align: 'right' },
                ]}
                rows={dead.rows}
                rowKey={(r) => r.batchId}
                emptyTitle="No dead stock"
                emptyMessage="Every batch on hand sold at least once in this period."
              />
            </>
          )}
        </>
      )}

      {tab === 'branches' && (
        <>
          <div className="bg-indigo-50 border border-indigo-100 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
            <span className="text-xs text-indigo-700">Looking for salesman-wise commission performance instead?</span>
            <Link to="/salesmen" className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-800">
              <UserRoundCog className="h-3.5 w-3.5" /> Open Salesmen <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          {branchPerfLoading || !branchPerf ? (
            <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
          ) : (
            <SimpleTable
              columns={[
                { header: 'Branch', render: (r) => <span className="font-semibold text-slate-700">{r.branchName}</span> },
                { header: 'Invoices', render: (r) => r.invoices },
                { header: 'Avg. Bill', render: (r) => currency(r.avgBillValue), align: 'right' },
                { header: 'Gross Profit', render: (r) => currency(r.grossProfit), align: 'right' },
                { header: 'Revenue', render: (r) => currency(r.revenue), align: 'right' },
              ]}
              rows={branchPerf.branches}
              rowKey={(r) => r.branchId}
              emptyTitle="No branch activity"
              emptyMessage="No sales recorded across any branch in this range."
            />
          )}
        </>
      )}
    </div>
  );
};

export default Reports;
