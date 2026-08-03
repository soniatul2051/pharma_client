import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Pill, Snowflake, AlertTriangle } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { SCHEDULE_LABELS, type Medicine, type ScheduleType } from '@/shared/types';
import * as medicineApi from '../api/medicine.api';
import { MedicineFormDrawer } from './MedicineFormDrawer';
import { BatchesDrawer } from './BatchesDrawer';

type Tab = 'all' | 'low-stock' | 'expiring';

const scheduleTone = (s: ScheduleType): 'slate' | 'amber' | 'rose' | 'purple' => {
  if (s === 'OTC') return 'slate';
  if (s === 'H' || s === 'H1') return 'amber';
  if (s === 'NARCOTIC') return 'purple';
  return 'rose';
};

export const Medicines: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [tab, setTab] = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [formMedicine, setFormMedicine] = useState<Medicine | null | undefined>(undefined);
  const [batchesFor, setBatchesFor] = useState<Medicine | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['medicines', search, page],
    queryFn: () => medicineApi.listMedicines({ search: search || undefined, page, limit: 20 }),
    enabled: tab === 'all',
  });

  const { data: lowStock, isLoading: lowStockLoading } = useQuery({
    queryKey: ['medicines-low-stock', activeBranchId],
    queryFn: () => medicineApi.listLowStockMedicines(activeBranchId ?? undefined),
    enabled: tab === 'low-stock',
  });

  const { data: expiring, isLoading: expiringLoading } = useQuery({
    queryKey: ['medicines-expiring', activeBranchId],
    queryFn: () => medicineApi.listExpiringBatches(activeBranchId ?? undefined),
    enabled: tab === 'expiring',
  });

  const columns: Column<Medicine>[] = [
    {
      key: 'name',
      header: 'Medicine',
      render: (m) => (
        <div>
          <div className="font-semibold text-slate-800 flex items-center gap-1.5">
            {m.name}
            {m.isColdChain && <Snowflake className="h-3.5 w-3.5 text-sky-500" />}
          </div>
          <div className="text-[11px] text-slate-400">{m.genericName || '—'} · {m.medicineId}</div>
        </div>
      ),
    },
    { key: 'manufacturer', header: 'Manufacturer', render: (m) => m.manufacturer || '—' },
    { key: 'category', header: 'Category', render: (m) => m.category || '—' },
    {
      key: 'schedule',
      header: 'Schedule',
      render: (m) => <Badge tone={scheduleTone(m.scheduleType)}>{SCHEDULE_LABELS[m.scheduleType]}</Badge>,
    },
    { key: 'gst', header: 'GST%', render: (m) => `${m.gstPercent}%` },
    { key: 'unit', header: 'Unit', render: (m) => m.unit },
    {
      key: 'status',
      header: 'Status',
      render: (m) => <Badge tone={m.isActive ? 'emerald' : 'slate'}>{m.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (m) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setFormMedicine(m);
          }}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Edit
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Medicines"
        subtitle="Medicine master, batches, and stock alerts"
        actions={
          <Button icon={Plus} onClick={() => setFormMedicine(null)}>
            Add Medicine
          </Button>
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
        {([
          ['all', 'All Medicines', Pill],
          ['low-stock', 'Low Stock', AlertTriangle],
          ['expiring', 'Expiring Batches', Snowflake],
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

      {tab === 'all' && (
        <>
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search by name, generic name, manufacturer, barcode…"
          />
          <DataTable
            columns={columns}
            data={data?.docs ?? []}
            rowKey={(m) => m._id}
            loading={isLoading}
            emptyTitle="No medicines yet"
            emptyMessage="Add your first medicine to start tracking inventory."
            onRowClick={(m) => setBatchesFor(m)}
          />
          {data && (
            <Pagination
              currentPage={data.currentPage}
              totalPages={data.totalPages}
              total={data.total}
              pageLimit={data.pageLimit}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      {tab === 'low-stock' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Medicine', 'Current Stock', 'Threshold', 'Unit'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowStockLoading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !lowStock || lowStock.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10"><EmptyState title="No low-stock medicines" message="Everything is above threshold right now." /></td></tr>
                ) : (
                  lowStock.map((item, i) => (
                    <tr key={`${item.medicine._id}-${i}`} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{item.medicine.name}</div>
                        <div className="text-[11px] text-slate-400">{item.medicine.genericName || '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="rose">{item.totalQuantity}</Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{item.medicine.lowStockThreshold}</td>
                      <td className="px-4 py-3 text-slate-500">{item.medicine.unit}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'expiring' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Medicine', 'Batch No', 'Branch', 'Expiry Date', 'Qty'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expiringLoading ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !expiring || expiring.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10"><EmptyState title="No batches expiring soon" message="Nothing is within its expiry alert window." /></td></tr>
                ) : (
                  expiring.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{b.medicineId.name}</div>
                        <div className="text-[11px] text-slate-400">{b.medicineId.genericName || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{b.batchNo}</td>
                      <td className="px-4 py-3 text-slate-500">{b.branchId.name}</td>
                      <td className="px-4 py-3">
                        <Badge tone="amber">
                          {new Date(b.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{b.quantity}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formMedicine !== undefined && (
        <MedicineFormDrawer
          medicine={formMedicine}
          onClose={() => setFormMedicine(undefined)}
          onSaved={() => {
            setFormMedicine(undefined);
            refetch();
          }}
        />
      )}

      {batchesFor && <BatchesDrawer medicine={batchesFor} onClose={() => setBatchesFor(null)} />}
    </div>
  );
};

export default Medicines;
