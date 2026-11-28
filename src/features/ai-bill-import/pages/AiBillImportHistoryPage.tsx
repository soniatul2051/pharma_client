import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, ExternalLink, RefreshCw, Sparkles, Eye } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Select } from '@/shared/ui/Field';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as aiBillImportApi from '../api/aiBillImport.api';
import type { AiBillImportRecord } from '../api/aiBillImport.api';

const statusTone = (status: string): 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate' => {
  if (status === 'completed') return 'emerald';
  if (status === 'partially_completed' || status === 'review_required') return 'amber';
  if (status === 'failed' || status === 'cancelled') return 'rose';
  if (status === 'ready_to_import') return 'indigo';
  return 'slate';
};

export const AiBillImportHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [importMode, setImportMode] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['ai-bill-import-history', page, search, status, importMode],
    queryFn: () =>
      aiBillImportApi.listImportHistory({
        page,
        limit: 20,
        search: search || undefined,
        status: status || undefined,
        importMode: importMode || undefined,
      }),
  });

  const handleDownloadSummary = async (id: string) => {
    try {
      const blob = await aiBillImportApi.downloadImportSummary(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-bill-import-${id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not download summary'));
    }
  };

  const handleRetry = async (id: string) => {
    try {
      await aiBillImportApi.retryImport(id);
      toast.success('Extraction retried');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Retry failed'));
    }
  };

  const columns: Column<AiBillImportRecord>[] = [
    {
      key: 'file',
      header: 'File / Invoice',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-800">{r.files[0]?.originalName || 'Uploaded Bill'}</div>
          <div className="text-[11px] text-slate-400">
            {r.invoice.invoiceNumber ? `Inv #${r.invoice.invoiceNumber}` : 'No invoice #'}
            {r.invoice.invoiceDate ? ` • ${r.invoice.invoiceDate}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'supplier',
      header: 'Supplier',
      render: (r) => r.supplier.name || '—',
    },
    {
      key: 'mode',
      header: 'Mode',
      render: (r) => (
        <Badge tone="slate">
          {r.importMode === 'opening_stock' ? 'Opening Stock' : 'Supplier Purchase'}
        </Badge>
      ),
    },
    {
      key: 'branch',
      header: 'Branch',
      render: (r) => (typeof r.branchId === 'object' ? r.branchId.name : '—'),
    },
    {
      key: 'stats',
      header: 'Medicines / Qty / Value',
      render: (r) => (
        <div className="text-xs">
          <span className="font-semibold text-slate-700">{r.medicines.length} items</span>
          {r.result && (
            <div className="text-[11px] text-slate-400">
              +{r.result.totalQuantityAdded} qty • ₹{r.result.totalPurchaseValue.toLocaleString('en-IN')}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={statusTone(r.status)}>{r.status.replace(/_/g, ' ')}</Badge>,
    },
    {
      key: 'users',
      header: 'Uploaded / Approved',
      render: (r) => (
        <div className="text-[11px] text-slate-500">
          <div>By: {typeof r.uploadedBy === 'object' ? r.uploadedBy.name : '—'}</div>
          {r.approvedBy && typeof r.approvedBy === 'object' && <div>Approved: {r.approvedBy.name}</div>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button
            size="xs"
            variant="ghost"
            icon={Eye}
            onClick={() => navigate(`/ai-bill-import?importId=${r._id}`)}
            title="Open / Continue"
          />
          {r.status === 'failed' && (
            <Button size="xs" variant="ghost" icon={RefreshCw} onClick={() => handleRetry(r._id)} title="Retry" />
          )}
          <Button
            size="xs"
            variant="ghost"
            icon={Download}
            onClick={() => handleDownloadSummary(r._id)}
            title="Download summary"
          />
          {r.result?.purchaseOrderId && (
            <Link to="/purchase-orders" title="View Purchase Orders">
              <Button size="xs" variant="ghost" icon={ExternalLink} />
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Bill Import History"
        subtitle="Audit log of uploaded supplier bills, extraction drafts, and confirmed inventory imports."
        actions={
          <Link to="/ai-bill-import">
            <Button icon={Sparkles}>New AI Bill Import</Button>
          </Link>
        }
      />

      <DataTable
        columns={columns}
        data={data?.docs ?? []}
        rowKey={(r) => r._id}
        loading={isLoading}
        emptyTitle="No AI bill imports yet"
        emptyMessage="Upload a supplier bill image or PDF to extract and import medicines."
        toolbar={
          <div className="flex flex-wrap items-center gap-2 w-full">
            <div className="w-64">
              <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search supplier, invoice #, file…" />
            </div>
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-44">
              <option value="">All statuses</option>
              <option value="review_required">Review Required</option>
              <option value="ready_to_import">Ready to Import</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
            <Select value={importMode} onChange={(e) => { setImportMode(e.target.value); setPage(1); }} className="w-44">
              <option value="">All modes</option>
              <option value="supplier_purchase">Supplier Purchase</option>
              <option value="opening_stock">Opening Inventory</option>
            </Select>
          </div>
        }
        totalItems={data?.total ?? 0}
        currentPage={page}
        pageSize={20}
        onPageChange={setPage}
      />
    </div>
  );
};
