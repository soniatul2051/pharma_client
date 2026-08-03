import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { FormField, Select, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import { TicketCategory, TicketStatus, type SupportTicket } from '@/shared/types';
import * as supportApi from '../api/support.api';

export const SupportTickets: React.FC = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState<TicketCategory>(TicketCategory.OTHER);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const { data: tickets, isLoading } = useQuery({ queryKey: ['support-tickets'], queryFn: () => supportApi.listSupportTickets() });

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await supportApi.createSupportTicket({ category, description });
      toast.success('Ticket raised');
      setShowForm(false);
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not raise ticket.'));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: TicketStatus) => {
    setUpdatingId(id);
    try {
      await supportApi.updateSupportTicket(id, { status });
      toast.success('Ticket updated');
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update ticket.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const columns: Column<SupportTicket>[] = [
    { key: 'category', header: 'Category', render: (t) => t.category.replace('_', ' ') },
    { key: 'description', header: 'Description', render: (t) => <span className="line-clamp-1">{t.description}</span> },
    { key: 'raisedBy', header: 'Raised By', render: (t) => refLabel(t.raisedBy) },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      key: 'actions',
      header: '',
      render: (t) => (
        <Select value={t.status} disabled={updatingId === t._id} onChange={(e) => handleStatusChange(t._id, e.target.value as TicketStatus)} className="py-1! text-xs" onClick={(e) => e.stopPropagation()}>
          {Object.values(TicketStatus).map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </Select>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Support Tickets" subtitle="Internal helpdesk for staff issues" actions={<Button icon={Plus} onClick={() => setShowForm((v) => !v)}>{showForm ? 'Cancel' : 'Raise Ticket'}</Button>} />

      {showForm && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
          <FormField label="Category" required>
            <Select value={category} onChange={(e) => setCategory(e.target.value as TicketCategory)}>
              {Object.values(TicketCategory).map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
            </Select>
          </FormField>
          <FormField label="Description" required>
            <Textarea required value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
          <Button size="sm" onClick={handleSubmit} loading={saving} disabled={!description}>Submit Ticket</Button>
        </div>
      )}

      <DataTable columns={columns} data={tickets ?? []} rowKey={(t) => t._id} loading={isLoading} emptyTitle="No tickets" emptyMessage="Raised support tickets will show up here." />
    </div>
  );
};

export default SupportTickets;
