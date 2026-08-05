import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { RowActionsMenu } from '@/shared/ui/RowActionsMenu';
import { Pencil, Ban } from 'lucide-react';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { refLabel } from '@/shared/lib/refs';
import { SchemeType, type Scheme } from '@/shared/types';
import * as schemeApi from '../api/scheme.api';
import { SchemeFormDrawer } from './SchemeFormDrawer';

export const Schemes: React.FC = () => {
  const [formScheme, setFormScheme] = useState<Scheme | null | undefined>(undefined);
  const queryClient = useQueryClient();

  const { data: schemes, isLoading } = useQuery({
    queryKey: ['schemes'],
    queryFn: () => schemeApi.listSchemes(),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['schemes'] });

  const handleDeactivate = async (scheme: Scheme) => {
    try {
      await schemeApi.deactivateScheme(scheme._id);
      toast.success('Scheme deactivated');
      invalidate();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not deactivate this scheme.'));
    }
  };

  const describe = (s: Scheme) =>
    s.type === SchemeType.BUY_X_GET_Y
      ? `Buy ${s.buyQty}, Get ${s.freeQty} Free`
      : s.slabs.map((sl) => `${sl.minQty}+ = ${sl.discountPct}%`).join(', ');

  const columns: Column<Scheme>[] = [
    {
      key: 'name',
      header: 'Scheme',
      render: (s) => (
        <div>
          <div className="font-semibold text-slate-800">{s.name}</div>
          <div className="text-[11px] text-slate-400">{s.medicineId ? refLabel(s.medicineId) : s.category}</div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (s) => <Badge tone={s.type === SchemeType.BUY_X_GET_Y ? 'sky' : 'purple'}>{s.type === SchemeType.BUY_X_GET_Y ? 'Buy X Get Y' : 'Slab Discount'}</Badge>,
    },
    { key: 'terms', header: 'Terms', render: (s) => <span className="text-xs text-slate-600">{describe(s)}</span> },
    {
      key: 'window',
      header: 'Active Window',
      render: (s) => (
        <span className="text-xs text-slate-500">
          {s.startDate ? new Date(s.startDate).toLocaleDateString('en-IN') : 'Always'}
          {s.endDate ? ` – ${new Date(s.endDate).toLocaleDateString('en-IN')}` : ''}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (s) => <Badge tone={s.isActive ? 'emerald' : 'slate'}>{s.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      key: 'actions',
      header: '',
      render: (s) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setFormScheme(s)}
            title="Edit"
            className="p-1.5 rounded-md border transition hover:opacity-85"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--body)' }}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          {s.isActive && (
            <RowActionsMenu
              actions={[{ label: 'Deactivate', icon: <Ban className="w-3.5 h-3.5" />, onClick: () => handleDeactivate(s), variant: 'danger' }]}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Schemes & Offers"
        subtitle="Buy-X-get-Y and quantity-slab discounts, applied automatically at billing"
        actions={<Button icon={Plus} onClick={() => setFormScheme(null)}>New Scheme</Button>}
      />

      <DataTable
        columns={columns}
        data={schemes ?? []}
        rowKey={(s) => s._id}
        loading={isLoading}
        emptyTitle="No schemes yet"
        emptyMessage="Create a buy-X-get-Y or slab-discount offer to run promotions at the counter."
      />

      {formScheme !== undefined && (
        <SchemeFormDrawer
          scheme={formScheme}
          onClose={() => setFormScheme(undefined)}
          onSaved={() => { setFormScheme(undefined); invalidate(); }}
        />
      )}
    </div>
  );
};

export default Schemes;
