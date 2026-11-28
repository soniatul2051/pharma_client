import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Boxes, Truck, IndianRupee, Package, AlertTriangle, CalendarClock, Sparkles } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { KpiCard } from '@/shared/ui/KpiCard';
import { FormField, Select } from '@/shared/ui/Field';
import { useSessionStore, useIsFeatureEnabled } from '@/features/auth/store/sessionStore';
import * as branchApi from '@/features/branch/api/branch.api';
import * as reportApi from '@/features/reports/api/report.api';
import * as inventoryApi from '../api/inventory.api';
import type { InventoryOverviewRow, SupplierStockRow } from '../api/inventory.api';
import { MedicineStockDrawer } from './MedicineStockDrawer';
import { SupplierStockDrawer } from './SupplierStockDrawer';

type Tab = 'overview' | 'suppliers';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const formatDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

export const Inventory: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const aiBillImportEnabled = useIsFeatureEnabled('ai_bill_import');
  const [tab, setTab] = useState<Tab>('overview');

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [branchFilter, setBranchFilter] = useState(activeBranchId ?? '');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  useEffect(() => {
    setBranchFilter(activeBranchId ?? '');
    setPage(1);
  }, [activeBranchId]);
  const [selectedMedicineId, setSelectedMedicineId] = useState<string | null>(null);

  const [supplierSearch, setSupplierSearch] = useState('');
  const [supplierPage, setSupplierPage] = useState(1);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);

  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: branchApi.listBranches });
  const branchId = branchFilter || undefined;

  const { data: stockSummary } = useQuery({
    queryKey: ['stock-report-summary', branchId],
    queryFn: () => reportApi.getStockReport({ branchId }),
    enabled: tab === 'overview',
  });

  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ['inventory-overview', search, page, branchId, lowStockOnly],
    queryFn: () => inventoryApi.listInventoryOverview({ search: search || undefined, page, limit: 20, branchId, lowStockOnly: lowStockOnly || undefined }),
    enabled: tab === 'overview',
  });

  const { data: supplierStock, isLoading: supplierStockLoading } = useQuery({
    queryKey: ['inventory-suppliers', supplierSearch, supplierPage],
    queryFn: () => inventoryApi.listSupplierStock({ search: supplierSearch || undefined, page: supplierPage, limit: 20 }),
    enabled: tab === 'suppliers',
  });

  const overviewColumns: Column<InventoryOverviewRow>[] = [
    {
      key: 'name',
      header: 'Medicine',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-800">{r.name}</div>
          <div className="text-[11px] text-slate-400">{r.genericName || r.manufacturer || '—'}</div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (r) => r.category || '—' },
    {
      key: 'stock',
      header: 'Current Stock',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-slate-700">{r.totalQuantity} {r.unit}</span>
          {r.isLowStock && <Badge tone="rose">Low</Badge>}
        </div>
      ),
    },
    { key: 'batchCount', header: 'Batches', render: (r) => r.batchCount },
    {
      key: 'expiry',
      header: 'Nearest Expiry',
      render: (r) => (r.nearestExpiry ? <span className="text-slate-600">{formatDate(r.nearestExpiry)}</span> : '—'),
    },
    { key: 'stockValue', header: 'Stock Value', render: (r) => <span className="font-semibold text-slate-700">{currency(r.stockValue)}</span> },
  ];

  const supplierColumns: Column<SupplierStockRow>[] = [
    {
      key: 'name',
      header: 'Supplier',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-800">{r.supplier.name}</div>
          <div className="text-[11px] text-slate-400">{r.supplier.supplierId} · {r.supplier.phone || '—'}</div>
        </div>
      ),
    },
    { key: 'medicineCount', header: 'Medicines Supplied', render: (r) => r.medicineCount },
    { key: 'currentStockQty', header: 'Current Stock Qty', render: (r) => r.currentStockQty },
    { key: 'currentStockValue', header: 'Current Stock Value', render: (r) => <span className="font-semibold text-slate-700">{currency(r.currentStockValue)}</span> },
    { key: 'lastSupplyDate', header: 'Last Supply', render: (r) => formatDate(r.lastSupplyDate) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inventory"
        subtitle="Live medicine stock and supplier-wise stock breakdown"
        actions={
          aiBillImportEnabled ? (
            <Link to="/ai-bill-import">
              <Button icon={Sparkles}>Import Supplier Bill</Button>
            </Link>
          ) : undefined
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
        {([
          ['overview', 'Stock Overview', Boxes],
          ['suppliers', 'By Supplier', Truck],
        ] as const).map(([key, label, Icon]) => (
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

      {tab === 'overview' && (
        <>
          {stockSummary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard icon={IndianRupee} gradient value={currency(stockSummary.summary.totalStockValue)} label="Stock Value" sub={`${stockSummary.summary.skuCount} SKUs on hand`} />
              <KpiCard icon={Package} chipClass="bg-indigo-50 text-indigo-600" value={String(stockSummary.summary.totalUnits)} label="Total Units" sub="Across all batches" />
              <KpiCard icon={AlertTriangle} chipClass="bg-amber-50 text-amber-600" value={String(stockSummary.summary.lowStockCount)} label="Low Stock Items" sub="At or below threshold" />
              <KpiCard icon={CalendarClock} chipClass="bg-rose-50 text-rose-600" value={String(stockSummary.summary.expiringCount)} label="Expiring Batches" sub="Within alert window" />
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name, generic name, manufacturer, barcode…" />
            </div>
            <FormField label="Branch">
              <Select value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }}>
                <option value="">All branches</option>
                {(branches ?? []).map((b) => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </Select>
            </FormField>
            <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => { setLowStockOnly(e.target.checked); setPage(1); }}
                className="h-3.5 w-3.5 accent-indigo-600 cursor-pointer"
              />
              Low stock only
            </label>
          </div>

          <DataTable
            columns={overviewColumns}
            data={overview?.docs ?? []}
            rowKey={(r) => r.medicineId}
            loading={overviewLoading}
            emptyTitle="No medicines found"
            emptyMessage="Try a different search or clear the low-stock filter."
            onRowClick={(r) => setSelectedMedicineId(r.medicineId)}
            totalItems={overview?.total}
            currentPage={page}
            pageSize={20}
            onPageChange={setPage}
          />
        </>
      )}

      {tab === 'suppliers' && (
        <>
          <SearchInput value={supplierSearch} onChange={(v) => { setSupplierSearch(v); setSupplierPage(1); }} placeholder="Search by supplier name, phone, or GSTIN…" />
          <DataTable
            columns={supplierColumns}
            data={supplierStock?.docs ?? []}
            rowKey={(r) => r.supplier._id}
            loading={supplierStockLoading}
            emptyTitle="No suppliers found"
            emptyMessage="No supplier has any recorded purchase history yet."
            onRowClick={(r) => setSelectedSupplierId(r.supplier._id)}
            totalItems={supplierStock?.total}
            currentPage={supplierPage}
            pageSize={20}
            onPageChange={setSupplierPage}
          />
        </>
      )}

      {selectedMedicineId && (
        <MedicineStockDrawer medicineId={selectedMedicineId} branchId={branchId} onClose={() => setSelectedMedicineId(null)} />
      )}

      {selectedSupplierId && <SupplierStockDrawer supplierId={selectedSupplierId} onClose={() => setSelectedSupplierId(null)} />}
    </div>
  );
};

export default Inventory;
