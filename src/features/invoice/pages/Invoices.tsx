import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Download, Upload, Eye, CreditCard, Ban, FileSpreadsheet, FileText, FileType } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { SearchInput } from '@/shared/ui/SearchInput';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Field';
import { StatusBadge } from '@/shared/ui/Badge';
import { RowActionsMenu } from '@/shared/ui/RowActionsMenu';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { InvoiceStatus, type Invoice } from '@/shared/types';
import * as invoiceApi from '../api/invoice.api';
import type { InvoiceExportFormat } from '../api/invoice.api';
import { InvoiceDetailDrawer } from './InvoiceDetailDrawer';
import { CancelInvoiceModal } from '../components/CancelInvoiceModal';
import { CollectInvoicePaymentModal } from '../components/CollectInvoicePaymentModal';
import { InvoiceBulkImportModal } from '../components/InvoiceBulkImportModal';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatLocalDate = (date: Date) => {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const DATE_PRESETS = ['all', 'today', 'yesterday', 'lastweek', 'lastmonth', 'custom'] as const;
type DatePreset = (typeof DATE_PRESETS)[number];

const EXPORT_FORMATS: { format: InvoiceExportFormat; label: string; icon: typeof FileSpreadsheet }[] = [
  { format: 'excel', label: 'Excel', icon: FileSpreadsheet },
  { format: 'csv', label: 'CSV', icon: FileText },
  { format: 'pdf', label: 'PDF', icon: FileType },
];

export const Invoices: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [detail, setDetail] = useState<Invoice | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null);
  const [collectTarget, setCollectTarget] = useState<Invoice | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState<InvoiceExportFormat | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (!exportMenuRef.current?.contains(e.target as Node)) setExportOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [exportOpen]);

  const handleDatePreset = (preset: DatePreset) => {
    setPage(1);
    setDatePreset(preset);
    const today = new Date();
    switch (preset) {
      case 'all': setFromDate(''); setToDate(''); break;
      case 'today': setFromDate(formatLocalDate(today)); setToDate(formatLocalDate(today)); break;
      case 'yesterday': {
        const d = new Date(today); d.setDate(today.getDate() - 1);
        setFromDate(formatLocalDate(d)); setToDate(formatLocalDate(d));
        break;
      }
      case 'lastweek': {
        const dow = (today.getDay() + 6) % 7;
        const monThis = new Date(today); monThis.setDate(today.getDate() - dow);
        const monLast = new Date(monThis); monLast.setDate(monThis.getDate() - 7);
        const sunLast = new Date(monThis); sunLast.setDate(monThis.getDate() - 1);
        setFromDate(formatLocalDate(monLast)); setToDate(formatLocalDate(sunLast));
        break;
      }
      case 'lastmonth': {
        const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const end = new Date(today.getFullYear(), today.getMonth(), 0);
        setFromDate(formatLocalDate(start)); setToDate(formatLocalDate(end));
        break;
      }
      case 'custom': break;
    }
  };

  const queryParams = {
    branchId: activeBranchId ?? undefined,
    status: status !== 'all' ? status : undefined,
    search: search || undefined,
    from: fromDate || undefined,
    to: toDate || undefined,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', queryParams, page],
    queryFn: () => invoiceApi.listInvoices({ ...queryParams, page, limit: 20 }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['invoices'] });

  const handleExport = async (format: InvoiceExportFormat) => {
    setExporting(format);
    setExportOpen(false);
    try {
      const blob = await invoiceApi.exportInvoices(queryParams, format);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoices.${format === 'excel' ? 'xlsx' : format}`;
      link.click();
      window.URL.revokeObjectURL(url);
    } finally {
      setExporting(null);
    }
  };

  const columns: Column<Invoice>[] = [
    {
      key: 'invNo',
      header: 'Invoice',
      render: (i) => (
        <div>
          <div className="font-semibold text-slate-800">{i.invNo}</div>
          <div className="text-[11px] text-slate-400">{new Date(i.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (i) => (
        <div>
          <div className="text-sm font-semibold text-slate-700">{typeof i.customerId === 'object' && i.customerId ? i.customerId.name : 'Walk-in'}</div>
          {typeof i.customerId === 'object' && i.customerId?.phone && <div className="text-[11px] text-slate-400">{i.customerId.phone}</div>}
        </div>
      ),
    },
    { key: 'items', header: 'Items', render: (i) => i.items.length },
    { key: 'total', header: 'Grand Total', render: (i) => currency(i.grandTotal) },
    { key: 'paid', header: 'Paid', render: (i) => currency(i.paidAmount) },
    { key: 'due', header: 'Due', render: (i) => (i.dueAmount > 0 ? <span className="text-rose-600 font-semibold">{currency(i.dueAmount)}</span> : '—') },
    { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    {
      key: 'actions',
      header: '',
      render: (i) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setDetail(i)}
            title="View"
            className="p-1.5 rounded-md border transition hover:opacity-85"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--body)' }}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <RowActionsMenu
            actions={[
              ...(i.dueAmount > 0 && i.status !== 'cancelled'
                ? [{ label: 'Collect Payment', icon: <CreditCard className="w-3.5 h-3.5" />, onClick: () => setCollectTarget(i), variant: 'success' as const }]
                : []),
              ...(i.status !== 'cancelled' && i.status !== 'draft'
                ? [{ label: 'Cancel Invoice', icon: <Ban className="w-3.5 h-3.5" />, onClick: () => setCancelTarget(i), variant: 'danger' as const }]
                : []),
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Invoices"
        subtitle="All completed sales for the active branch"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" icon={Upload} onClick={() => setImportOpen(true)}>Import</Button>
            <div className="relative" ref={exportMenuRef}>
              <Button variant="secondary" icon={Download} onClick={() => setExportOpen((v) => !v)} loading={!!exporting}>
                Export
              </Button>
              {exportOpen && (
                <div className="absolute right-0 mt-1 w-36 bg-white border border-slate-200 rounded-xl shadow-lg z-10 overflow-hidden">
                  {EXPORT_FORMATS.map(({ format, label, icon: Icon }) => (
                    <button
                      key={format}
                      onClick={() => handleExport(format)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <Icon className="h-3.5 w-3.5" /> {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Link to="/billing">
              <Button icon={Plus}>New Sale</Button>
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Search by invoice no, customer name or phone…"
        />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-auto">
          <option value="all">All Status</option>
          {Object.values(InvoiceStatus).map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </Select>
        <Select value={datePreset} onChange={(e) => handleDatePreset(e.target.value as DatePreset)} className="w-auto">
          <option value="all">All Dates</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="lastweek">Last Week</option>
          <option value="lastmonth">Last Month</option>
          <option value="custom">Custom Range</option>
        </Select>
        {datePreset === 'custom' && (
          <>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
            />
            <input
              type="date"
              value={toDate}
              max={formatLocalDate(new Date())}
              onChange={(e) => { setToDate(e.target.value); setPage(1); }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
            />
          </>
        )}
      </div>

      <DataTable
        columns={columns}
        data={data?.docs ?? []}
        rowKey={(i) => i._id}
        loading={isLoading}
        emptyTitle="No invoices yet"
        emptyMessage="Completed sales from Billing (POS) will show up here."
        onRowClick={(i) => setDetail(i)}
      />
      {data && (
        <Pagination currentPage={data.currentPage} totalPages={data.totalPages} total={data.total} pageLimit={data.pageLimit} onPageChange={setPage} />
      )}

      {detail && <InvoiceDetailDrawer invoice={detail} onClose={() => setDetail(null)} onChanged={invalidate} />}

      {cancelTarget && (
        <CancelInvoiceModal
          invoice={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onCancelled={() => { setCancelTarget(null); invalidate(); }}
        />
      )}

      {collectTarget && (
        <CollectInvoicePaymentModal
          invoice={collectTarget}
          onClose={() => setCollectTarget(null)}
          onCollected={() => { setCollectTarget(null); invalidate(); }}
        />
      )}

      {importOpen && activeBranchId && (
        <InvoiceBulkImportModal
          branchId={activeBranchId}
          onClose={() => setImportOpen(false)}
          onImported={() => { invalidate(); }}
        />
      )}
    </div>
  );
};

export default Invoices;
