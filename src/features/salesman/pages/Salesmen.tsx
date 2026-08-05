import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Users, TrendingUp, Pencil, Ban } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { RowActionsMenu } from '@/shared/ui/RowActionsMenu';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { refLabel } from '@/shared/lib/refs';
import type { Salesman } from '@/shared/types';
import * as salesmanApi from '../api/salesman.api';
import { SalesmanFormDrawer } from './SalesmanFormDrawer';

type Tab = 'salesmen' | 'commission';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const Salesmen: React.FC = () => {
  const [tab, setTab] = useState<Tab>('salesmen');
  const [formSalesman, setFormSalesman] = useState<Salesman | null | undefined>(undefined);
  const queryClient = useQueryClient();

  const { data: salesmen, isLoading } = useQuery({
    queryKey: ['salesmen'],
    queryFn: salesmanApi.listSalesmen,
    enabled: tab === 'salesmen',
  });

  const { data: report, isLoading: reportLoading } = useQuery({
    queryKey: ['commission-report'],
    queryFn: () => salesmanApi.getCommissionReport(),
    enabled: tab === 'commission',
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['salesmen'] });

  const handleToggleActive = async (s: Salesman) => {
    try {
      await salesmanApi.updateSalesman(s._id, { isActive: !s.isActive });
      toast.success(s.isActive ? 'Salesman deactivated' : 'Salesman reactivated');
      invalidate();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update this salesman.'));
    }
  };

  const columns: Column<Salesman>[] = [
    {
      key: 'name',
      header: 'Salesman',
      render: (s) => (
        <div>
          <div className="font-semibold text-slate-800">{refLabel(s.userId)}</div>
          {s.assignedRoute && <div className="text-[11px] text-slate-400">{s.assignedRoute}</div>}
        </div>
      ),
    },
    { key: 'commission', header: 'Commission %', render: (s) => `${s.commissionRulePct}%` },
    { key: 'status', header: 'Status', render: (s) => <Badge tone={s.isActive ? 'emerald' : 'slate'}>{s.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      key: 'actions',
      header: '',
      render: (s) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setFormSalesman(s)}
            title="Edit"
            className="p-1.5 rounded-md border transition hover:opacity-85"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--body)' }}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <RowActionsMenu
            actions={[{ label: s.isActive ? 'Deactivate' : 'Reactivate', icon: <Ban className="w-3.5 h-3.5" />, onClick: () => handleToggleActive(s), variant: s.isActive ? 'danger' : 'success' }]}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Salesmen & Commissions"
        subtitle="FR-7.2 — assign salesmen to wholesale invoices and track commission earned"
        actions={tab === 'salesmen' ? <Button icon={Plus} onClick={() => setFormSalesman(null)}>Register Salesman</Button> : undefined}
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
        {([['salesmen', 'Salesmen', Users], ['commission', 'Commission Report', TrendingUp]] as const).map(([key, label, Icon]) => (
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

      {tab === 'salesmen' && (
        <DataTable
          columns={columns}
          data={salesmen ?? []}
          rowKey={(s) => s._id}
          loading={isLoading}
          emptyTitle="No salesmen yet"
          emptyMessage="Register a staff user as a salesman to start tracking commission."
        />
      )}

      {tab === 'commission' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Salesman', 'Invoices', 'Total Sales', 'Commission Earned'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportLoading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !report || report.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">No commission earned yet.</td></tr>
                ) : (
                  report.map((r) => (
                    <tr key={r.salesmanId} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-semibold text-slate-800">{r.name}</td>
                      <td className="px-4 py-3 text-slate-600">{r.invoiceCount}</td>
                      <td className="px-4 py-3 text-slate-600">{currency(r.totalSales)}</td>
                      <td className="px-4 py-3 font-bold text-emerald-600">{currency(r.totalCommission)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formSalesman !== undefined && (
        <SalesmanFormDrawer
          salesman={formSalesman}
          onClose={() => setFormSalesman(undefined)}
          onSaved={() => { setFormSalesman(undefined); invalidate(); }}
        />
      )}
    </div>
  );
};

export default Salesmen;
