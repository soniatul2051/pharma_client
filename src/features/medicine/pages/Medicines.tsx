import { useSearchParams, useNavigate } from 'react-router-dom';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Pill, Snowflake, AlertTriangle, Pencil, Trash2, Barcode as BarcodeIcon, Upload, Download, ScrollText, BellRing, Layers, FilterX, BookOpen, Sparkles } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { RowActionsMenu } from '@/shared/ui/RowActionsMenu';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore, useIsFeatureEnabled } from '@/features/auth/store/sessionStore';
import { usePermission } from '@/shared/lib/usePermission';
import { SCHEDULE_LABELS, type Medicine, type ScheduleType } from '@/shared/types';
import * as medicineApi from '../api/medicine.api';
import * as notificationApi from '@/features/notifications/api/notification.api';
import { MedicineFormDrawer } from './MedicineFormDrawer';
import { GlobalCatalogDrawer } from './GlobalCatalogDrawer';
import { BatchesDrawer } from './BatchesDrawer';
import { StockLedgerTab } from './StockLedgerTab';
import { BarcodeLabelModal } from '../components/BarcodeLabelModal';
import { QueuedImportModal } from '@/shared/components/QueuedImportModal';
import { QueuedExportModal } from '@/shared/components/QueuedExportModal';
import { MenuButton } from '@/shared/ui/MenuButton';
import { usePersistedPageSize } from '@/shared/lib/usePersistedPageSize';
import { MEDICINE_IMPORT_FIELDS } from '../components/medicineImportFields';
import { BATCH_IMPORT_FIELDS } from '../components/batchImportFields';

type Tab = 'all' | 'low-stock' | 'overstock' | 'expiring' | 'ledger';

const scheduleTone = (s: ScheduleType): 'slate' | 'amber' | 'rose' | 'purple' => {
  if (s === 'OTC') return 'slate';
  if (s === 'H' || s === 'H1') return 'amber';
  if (s === 'NARCOTIC') return 'purple';
  return 'rose';
};

export const Medicines: React.FC = () => {
  const navigate = useNavigate();
  const aiBillImportEnabled = useIsFeatureEnabled('ai_bill_import');
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const business = useSessionStore((s) => s.business);
  const { hasPermission } = usePermission();
  const canCreate = hasPermission('medicine_management', 'create');
  const canUpdate = hasPermission('medicine_management', 'update');
  const canDelete = hasPermission('medicine_management', 'delete');
  const [tab, setTab] = useState<Tab>('all');
  // Seeded from ?q= so a global-search hit lands on the record rather than
  // an unfiltered list — this app has no detail routes, only list pages.
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePersistedPageSize('medicines');
  const [formMedicine, setFormMedicine] = useState<Medicine | null | undefined>(undefined);
  const [batchesFor, setBatchesFor] = useState<Medicine | null>(null);
  const [barcodeFor, setBarcodeFor] = useState<Medicine | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Medicine | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Two datasets live on this page — the medicine master and the stock
  // batches held against it — and each supports import and export.
  const [ioModal, setIoModal] = useState<'import-medicines' | 'export-medicines' | 'import-batches' | 'export-batches' | null>(null);
  const [globalCatalogOpen, setGlobalCatalogOpen] = useState(false);
  const [notifying, setNotifying] = useState<'low-stock' | 'expiring' | null>(null);

  const handleNotify = async (kind: 'low-stock' | 'expiring') => {
    setNotifying(kind);
    try {
      const result = kind === 'low-stock'
        ? await notificationApi.dispatchLowStockAlerts(activeBranchId ?? undefined)
        : await notificationApi.dispatchExpiryAlerts(activeBranchId ?? undefined);
      toast.success(result.alerted > 0 ? `Notified ${result.alerted} team member(s) about ${result.itemCount} item(s).` : 'Nothing to alert on right now.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not send the alert.'));
    } finally {
      setNotifying(null);
    }
  };

  const { data, isLoading, refetch } = useQuery({
    // pageSize is part of the key — changing rows-per-page must refetch, not
    // re-slice a cached page of a different size.
    queryKey: ['medicines', search, page, pageSize],
    queryFn: () => medicineApi.listMedicines({ search: search || undefined, page, limit: pageSize }),
    enabled: tab === 'all',
  });

  const { data: lowStock, isLoading: lowStockLoading } = useQuery({
    queryKey: ['medicines-low-stock', activeBranchId],
    queryFn: () => medicineApi.listLowStockMedicines(activeBranchId ?? undefined),
    enabled: tab === 'low-stock',
  });

  const { data: overstock, isLoading: overstockLoading } = useQuery({
    queryKey: ['medicines-overstock', activeBranchId],
    queryFn: () => medicineApi.listOverstockMedicines(activeBranchId ?? undefined),
    enabled: tab === 'overstock',
  });

  const { data: expiring, isLoading: expiringLoading } = useQuery({
    queryKey: ['medicines-expiring', activeBranchId],
    queryFn: () => medicineApi.listExpiringBatches(activeBranchId ?? undefined),
    enabled: tab === 'expiring',
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await medicineApi.deleteMedicine(deleteTarget._id);
      toast.success('Medicine deactivated.');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not deactivate this medicine.'));
    } finally {
      setDeleting(false);
    }
  };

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
    { key: 'hsnCode', header: 'HSN', render: (m) => m.hsnCode || '—' },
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
        <div onClick={(e) => e.stopPropagation()}>
          <RowActionsMenu
            actions={[
              ...(canUpdate ? [{ label: 'Edit', icon: <Pencil className="w-3.5 h-3.5" />, onClick: () => setFormMedicine(m) }] : []),
              { label: 'Barcode / QR', icon: <BarcodeIcon className="w-3.5 h-3.5" />, onClick: () => setBarcodeFor(m) },
              ...(canDelete ? [{ label: 'Deactivate', icon: <Trash2 className="w-3.5 h-3.5" />, onClick: () => setDeleteTarget(m), variant: 'danger' as const, separatorAfter: false }] : []),
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    // Fills the viewport instead of growing past it — see Invoices.tsx. The tab
    // panels below each take the remaining height and scroll internally.
    <div className="h-full flex flex-col gap-5 min-h-0">
      <PageHeader
        title="Medicines"
        subtitle="Medicine master, batches, and stock alerts"
        actions={
          // Export only reads, so it isn't gated behind create the way
          // importing and adding are.
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <MenuButton
              label="Export"
              icon={Download}
              items={[
                { label: 'Medicine master', hint: 'Catalogue, prices, GST, schedule', icon: Pill, onClick: () => setIoModal('export-medicines') },
                { label: 'Stock batches', hint: 'Batch no, expiry, quantity on hand', icon: Layers, onClick: () => setIoModal('export-batches') },
              ]}
            />
            {canCreate && (
              <>
                <MenuButton
                  label="Bulk Import"
                  icon={Upload}
                  items={[
                    { label: 'Medicine master', hint: 'Add or update medicines', icon: Pill, onClick: () => setIoModal('import-medicines') },
                    { label: 'Stock batches', hint: 'Opening stock for this branch', icon: Layers, onClick: () => setIoModal('import-batches') },
                    ...(aiBillImportEnabled
                      ? [{ label: 'AI Bill Import', hint: 'Extract medicines from bill image/PDF', icon: Sparkles, onClick: () => navigate('/ai-bill-import') }]
                      : []),
                  ]}
                />
                <Button variant="secondary" icon={BookOpen} onClick={() => setGlobalCatalogOpen(true)}>
                  Global Catalog
                </Button>
                <Button icon={Plus} onClick={() => setFormMedicine(null)}>
                  Add Medicine
                </Button>
              </>
            )}
          </div>
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto hide-scrollbar shrink-0">
        {([
          ['all', 'All Medicines', Pill],
          ['low-stock', 'Low Stock', AlertTriangle],
          ['overstock', 'Overstock', Layers],
          ['expiring', 'Expiring Batches', Snowflake],
          ['ledger', 'Stock Ledger', ScrollText],
        ] as const).map(([key, label, Icon]) => (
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
        <DataTable
          className="flex-1 min-h-0"
          columns={columns}
          data={data?.docs ?? []}
          rowKey={(m) => m._id}
          loading={isLoading}
          emptyTitle="No medicines yet"
          emptyMessage="Add your first medicine to start tracking inventory."
          onRowClick={(m) => setBatchesFor(m)}
          // Search sits in the table's own toolbar rather than floating above
          // it, so the control lives inside the card it acts on. Bounded width
          // rather than flex-1 — letting it grow strands it across the row and
          // leaves nowhere for a filter to sit beside it later.
          toolbar={
            <>
              <div className="w-full sm:w-80 sm:shrink-0">
                <SearchInput
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Search by name, generic name, manufacturer, barcode…"
                />
              </div>
              {search && (
                <Button variant="secondary" size="sm" icon={FilterX} onClick={() => { setSearch(''); setPage(1); }}>
                  Clear
                </Button>
              )}
              <span className="ml-auto text-xs hidden sm:inline" style={{ color: 'var(--faint)' }}>
                {data ? `${data.total.toLocaleString()} medicine${data.total === 1 ? '' : 's'}` : ''}
              </span>
            </>
          }
          // Built-in footer: passing onPageSizeChange is what surfaces the
          // rows-per-page select. It resets to page 1 on change itself.
          totalItems={data?.total ?? 0}
          currentPage={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}

      {tab === 'low-stock' && (
        // flex-1/min-h-0 so a long list scrolls inside the card rather than
        // overflowing the viewport-height page it now sits in.
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex-1 min-h-0 flex flex-col">
          {!!lowStock?.length && (
            <div className="flex justify-end px-4 pt-4">
              <Button size="sm" variant="secondary" icon={BellRing} loading={notifying === 'low-stock'} onClick={() => handleNotify('low-stock')}>
                Notify Inventory Manager
              </Button>
            </div>
          )}
          <div className="overflow-auto flex-1 min-h-0">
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

      {tab === 'overstock' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex-1 min-h-0 flex flex-col">
          <div className="overflow-auto flex-1 min-h-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Medicine', 'Current Stock', 'Max Level', 'Unit'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overstockLoading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !overstock || overstock.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10"><EmptyState title="No overstocked medicines" message="Nothing is above its maximum stock level. Set a Max Stock Level on a medicine to start tracking overstock." /></td></tr>
                ) : (
                  overstock.map((item, i) => (
                    <tr key={`${item.medicine._id}-${i}`} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{item.medicine.name}</div>
                        <div className="text-[11px] text-slate-400">{item.medicine.genericName || '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="amber">{item.totalQuantity}</Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{item.medicine.maxStockLevel}</td>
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
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex-1 min-h-0 flex flex-col">
          {!!expiring?.length && (
            <div className="flex justify-end px-4 pt-4">
              <Button size="sm" variant="secondary" icon={BellRing} loading={notifying === 'expiring'} onClick={() => handleNotify('expiring')}>
                Notify Inventory Manager
              </Button>
            </div>
          )}
          <div className="overflow-auto flex-1 min-h-0">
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

      {tab === 'ledger' && (
        // No overflow here — StockLedgerTab is a DataTable in scroll mode and
        // scrolls its own body. A scrolling wrapper on top would give two
        // nested scrollbars and detach the sticky header from the viewport.
        <div className="flex-1 min-h-0">
          <StockLedgerTab />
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

      {barcodeFor && business && (
        <BarcodeLabelModal
          medicine={barcodeFor}
          businessName={business.businessName}
          onClose={() => setBarcodeFor(null)}
          onSaved={() => {
            setBarcodeFor(null);
            refetch();
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Deactivate Medicine?"
          message={`"${deleteTarget.name}" will be hidden from billing/inventory lists but its batch and invoice history is kept.`}
          confirmLabel="Deactivate"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {ioModal === 'import-medicines' && (
        <QueuedImportModal
          api={medicineApi.medicineIo}
          title="Bulk Import Medicines"
          queryKey="medicine-bulk-upload"
          targetFields={MEDICINE_IMPORT_FIELDS}
          matchingNote="Existing medicines are matched on barcode (or name + manufacturer) and left as they are, not duplicated."
          skippedNote="Skipped rows were missing a name, or repeated a barcode already present in the file."
          onClose={() => setIoModal(null)}
          onImported={refetch}
        />
      )}

      {ioModal === 'export-medicines' && (
        <QueuedExportModal
          api={medicineApi.medicineIo}
          title="Export Medicines"
          entityNoun="medicines"
          queryKey="medicine-export"
          params={search ? { search } : undefined}
          filterNotes={search ? [`Filtered by your current search: \u201C${search}\u201D`] : undefined}
          onClose={() => setIoModal(null)}
        />
      )}

      {ioModal === 'import-batches' && (
        <QueuedImportModal
          api={medicineApi.batchIo}
          title="Import Opening Stock"
          queryKey="batch-bulk-upload"
          targetFields={BATCH_IMPORT_FIELDS}
          uploadParams={{ branchId: activeBranchId ?? undefined }}
          blockedReason={activeBranchId ? undefined : 'Select a branch first — stock is always held by a branch.'}
          matchingNote="Every row must match a medicine that already exists, by code or exact name. Re-running the same file is a no-op rather than doubling stock."
          skippedNote="Skipped rows had no matching medicine, or were missing a batch no, expiry, price or quantity."
          onClose={() => setIoModal(null)}
          onImported={refetch}
        />
      )}

      {ioModal === 'export-batches' && (
        <QueuedExportModal
          api={medicineApi.batchIo}
          title="Export Stock Batches"
          entityNoun="batches"
          queryKey="batch-export"
          params={{ branchId: activeBranchId ?? 'all' }}
          filterNotes={[
            activeBranchId ? 'Stock for your active branch only.' : 'Stock across all branches.',
          ]}
          onClose={() => setIoModal(null)}
        />
      )}
      {globalCatalogOpen && (
        <GlobalCatalogDrawer
          onClose={() => setGlobalCatalogOpen(false)}
          onAdopted={refetch}
        />
      )}
    </div>
  );
};

export default Medicines;
