import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, FileSpreadsheet, FileText, FileType } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Field';
import { ExportMenu, downloadBlob, type ExportMenuOption } from '@/shared/ui/ExportMenu';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import { ClaimStatus, type InsuranceClaim } from '@/shared/types';
import * as insuranceApi from '../api/insurance.api';
import type { ClaimExportFormat } from '../api/insurance.api';
import { SubmitClaimDrawer } from './SubmitClaimDrawer';

const EXPORT_FORMATS: ExportMenuOption<ClaimExportFormat>[] = [
  { format: 'excel', label: 'Excel', icon: FileSpreadsheet },
  { format: 'csv', label: 'CSV', icon: FileText },
  { format: 'pdf', label: 'PDF', icon: FileType },
];

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const InsuranceClaims: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['insurance-claims', page],
    queryFn: () => insuranceApi.listClaims({ page, limit: 20 }),
  });

  const handleExport = async (format: ClaimExportFormat) => {
    const blob = await insuranceApi.exportClaims({}, format);
    downloadBlob(blob, `insurance-claims.${format === 'excel' ? 'xlsx' : format}`);
  };

  const handleStatusChange = async (id: string, status: ClaimStatus) => {
    setUpdatingId(id);
    try {
      await insuranceApi.updateClaimStatus(id, status);
      toast.success('Claim status updated');
      queryClient.invalidateQueries({ queryKey: ['insurance-claims'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update claim status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const columns: Column<InsuranceClaim>[] = [
    { key: 'customer', header: 'Customer', render: (c) => <div className="font-semibold text-slate-800">{refLabel(c.customerId)}</div> },
    { key: 'policy', header: 'Policy', render: (c) => <div>{c.policyNo}<div className="text-[11px] text-slate-400">{c.insurerName || '—'}</div></div> },
    { key: 'bill', header: 'Bill Amount', render: (c) => currency(c.billAmount) },
    { key: 'copay', header: 'Co-pay', render: (c) => currency(c.copayAmount) },
    { key: 'claim', header: 'Claim Amount', render: (c) => <Badge tone="indigo">{currency(c.claimAmount)}</Badge> },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'actions',
      header: '',
      render: (c) => (
        <Select
          value={c.status}
          disabled={updatingId === c._id}
          onChange={(e) => handleStatusChange(c._id, e.target.value as ClaimStatus)}
          className="!py-1 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          {Object.values(ClaimStatus).map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Insurance Claims"
        subtitle="Co-payment calculation and TPA claim status tracking"
        actions={
          <div className="flex items-center gap-2">
            <ExportMenu formats={EXPORT_FORMATS} onExport={handleExport} />
            <Button icon={Plus} onClick={() => setShowForm(true)}>Submit Claim</Button>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={data?.docs ?? []}
        rowKey={(c) => c._id}
        loading={isLoading}
        emptyTitle="No claims submitted"
        emptyMessage="Submit a claim against an invoice for a customer with an insurance policy on file."
      />
      {data && <Pagination currentPage={data.currentPage} totalPages={data.totalPages} total={data.total} pageLimit={data.pageLimit} onPageChange={setPage} />}

      {showForm && <SubmitClaimDrawer onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); refetch(); }} />}
    </div>
  );
};

export default InsuranceClaims;
