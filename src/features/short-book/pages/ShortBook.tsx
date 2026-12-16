import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookMarked, Download, Plus, Trash2 } from 'lucide-react';
import { toast } from '@/shared/stores/toastStore';
import { PageHeader } from '@/shared/ui/PageHeader';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { Badge, type BadgeTone } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import * as shortBookApi from '../api/shortBook.api';
import type { ShortBookStatus } from '../api/shortBook.api';

const STATUS_TONE: Record<ShortBookStatus, BadgeTone> = {
  open: 'amber',
  ordered: 'sky',
  fulfilled: 'emerald',
  dismissed: 'slate',
};

const thClass = 'text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider';

export const ShortBook: React.FC = () => {
  const queryClient = useQueryClient();
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [status, setStatus] = useState<string>('open');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [medicineName, setMedicineName] = useState('');
  const [requestedQty, setRequestedQty] = useState('1');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['short-book', activeBranchId, status, search, page],
    queryFn: () =>
      shortBookApi.listShortBook({
        branchId: activeBranchId || undefined,
        status: status || undefined,
        search: search || undefined,
        page,
        limit: 25,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      if (!activeBranchId) throw new Error('Select a branch first.');
      return shortBookApi.createShortBookEntry({
        branchId: activeBranchId,
        medicineName: medicineName.trim(),
        requestedQty: Math.max(1, Number(requestedQty) || 1),
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Added to short-book');
      setMedicineName('');
      setRequestedQty('1');
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['short-book'] });
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Failed to add entry')),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: ShortBookStatus }) =>
      shortBookApi.updateShortBookEntry(id, { status: nextStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['short-book'] });
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Failed to update status')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => shortBookApi.deleteShortBookEntry(id),
    onSuccess: () => {
      toast.success('Removed entry');
      queryClient.invalidateQueries({ queryKey: ['short-book'] });
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Failed to delete entry')),
  });

  const handleExport = async () => {
    try {
      const blob = await shortBookApi.exportShortBookCsv({
        branchId: activeBranchId || undefined,
        status: status || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'short-book.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Export failed'));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Short-Book / Want-Book"
        subtitle="Track out-of-stock or requested medicines for procurement and customer callbacks"
        actions={
          <Button variant="secondary" icon={Download} onClick={handleExport}>
            Export CSV
          </Button>
        }
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!medicineName.trim()) return;
          createMutation.mutate();
        }}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
      >
        <div className="md:col-span-2">
          <FormField label="Medicine / Product Name">
            <Input
              value={medicineName}
              placeholder="e.g. Dolo 650mg"
              onChange={(e) => setMedicineName(e.target.value)}
              required
            />
          </FormField>
        </div>
        <FormField label="Qty">
          <Input
            type="number"
            min={1}
            value={requestedQty}
            onChange={(e) => setRequestedQty(e.target.value)}
          />
        </FormField>
        <FormField label="Customer Name">
          <Input
            value={customerName}
            placeholder="Optional"
            onChange={(e) => setCustomerName(e.target.value)}
          />
        </FormField>
        <FormField label="Customer Phone">
          <Input
            value={customerPhone}
            placeholder="Optional"
            onChange={(e) => setCustomerPhone(e.target.value)}
          />
        </FormField>
        <Button type="submit" icon={Plus} loading={createMutation.isPending}>
          Quick Add
        </Button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-end gap-3">
        <FormField label="Search">
          <Input
            value={search}
            placeholder="Medicine or customer…"
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </FormField>
        <FormField label="Status">
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="ordered">Ordered</option>
            <option value="fulfilled">Fulfilled</option>
            <option value="dismissed">Dismissed</option>
          </Select>
        </FormField>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className={thClass}>Medicine</th>
                <th className={thClass}>Qty</th>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Status</th>
                <th className={`${thClass} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td>
                </tr>
              ) : !data || data.docs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10">
                    <EmptyState
                      icon={BookMarked}
                      title="Short-book is empty"
                      message="Add out-of-stock or customer-requested items above to track them for your next PO."
                    />
                  </td>
                </tr>
              ) : (
                data.docs.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{item.medicineName}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-700">{item.requestedQty}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.customerName || item.customerPhone
                        ? `${item.customerName ?? ''} ${item.customerPhone ? `(${item.customerPhone})` : ''}`.trim()
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[item.status]}>{item.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {item.status === 'open' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => updateMutation.mutate({ id: item._id, nextStatus: 'ordered' })}
                        >
                          Mark Ordered
                        </Button>
                      )}
                      {item.status === 'ordered' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => updateMutation.mutate({ id: item._id, nextStatus: 'fulfilled' })}
                        >
                          Fulfilled
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Trash2}
                        onClick={() => deleteMutation.mutate(item._id)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
