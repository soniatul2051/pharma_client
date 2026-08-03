import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Megaphone, Star, Gift } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import type { Campaign, Feedback } from '@/shared/types';
import * as crmApi from '../api/crm.api';
import { CampaignFormDrawer } from './CampaignFormDrawer';

type Tab = 'campaigns' | 'feedback' | 'reminders';

export const CRMAndMarketing: React.FC = () => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('campaigns');
  const [showForm, setShowForm] = useState(false);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [sendingReminders, setSendingReminders] = useState(false);

  const { data: campaigns, isLoading: campaignsLoading } = useQuery({
    queryKey: ['campaigns'],
    queryFn: crmApi.listCampaigns,
    enabled: tab === 'campaigns',
  });

  const { data: feedback, isLoading: feedbackLoading } = useQuery({
    queryKey: ['feedback'],
    queryFn: () => crmApi.listFeedback(),
    enabled: tab === 'feedback',
  });

  const handleDispatch = async (id: string) => {
    setDispatchingId(id);
    try {
      await crmApi.dispatchCampaign(id);
      toast.success('Campaign dispatched');
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not dispatch campaign.'));
    } finally {
      setDispatchingId(null);
    }
  };

  const handleSendBirthdayReminders = async () => {
    setSendingReminders(true);
    try {
      const result = await crmApi.dispatchBirthdayReminders();
      toast.success(`Sent to ${result.customersMatched} customer(s) with a birthday today`);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not send reminders.'));
    } finally {
      setSendingReminders(false);
    }
  };

  const campaignColumns: Column<Campaign>[] = [
    { key: 'name', header: 'Campaign', render: (c) => <div className="font-semibold text-slate-800">{c.name}</div> },
    { key: 'channel', header: 'Channel', render: (c) => <Badge tone="slate">{c.channel}</Badge> },
    { key: 'status', header: 'Status', render: (c) => <Badge tone={c.status === 'sent' ? 'emerald' : c.status === 'failed' ? 'rose' : 'slate'}>{c.status}</Badge> },
    { key: 'delivery', header: 'Delivery', render: (c) => (c.status === 'draft' ? '—' : `${c.deliveryStats.sent}/${c.deliveryStats.total} sent`) },
    {
      key: 'actions',
      header: '',
      render: (c) => c.status === 'draft' ? (
        <button disabled={dispatchingId === c._id} onClick={() => handleDispatch(c._id)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50">
          Dispatch
        </button>
      ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="CRM & Marketing"
        subtitle="Campaigns, customer feedback, and birthday/anniversary reminders"
        actions={tab === 'campaigns' ? <Button icon={Plus} onClick={() => setShowForm(true)}>New Campaign</Button> : undefined}
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200">
        {([
          ['campaigns', 'Campaigns', Megaphone],
          ['feedback', 'Feedback', Star],
          ['reminders', 'Reminders', Gift],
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

      {tab === 'campaigns' && (
        <DataTable
          columns={campaignColumns}
          data={campaigns ?? []}
          rowKey={(c) => c._id}
          loading={campaignsLoading}
          emptyTitle="No campaigns yet"
          emptyMessage="Create a campaign to reach a customer segment via SMS/WhatsApp/email."
        />
      )}

      {tab === 'feedback' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Date', 'Customer', 'Rating', 'Comment'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {feedbackLoading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !feedback || feedback.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10"><EmptyState icon={Star} title="No feedback yet" message="Post-purchase feedback will show up here." /></td></tr>
                ) : (
                  feedback.map((f: Feedback) => (
                    <tr key={f._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 text-slate-600">{new Date(f.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{refLabel(f.customerId)}</td>
                      <td className="px-4 py-3"><Badge tone={f.rating >= 4 ? 'emerald' : f.rating >= 3 ? 'amber' : 'rose'}>{f.rating} / 5</Badge></td>
                      <td className="px-4 py-3 text-slate-500">{f.comment || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reminders' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-lg space-y-3">
          <h3 className="text-sm font-bold text-slate-800">Birthday Reminders</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Sends an SMS to every customer whose birthday is today. This is an on-demand trigger — point an external
            scheduler at this if you want it to run automatically every day.
          </p>
          <Button size="sm" onClick={handleSendBirthdayReminders} loading={sendingReminders}>Send Today's Birthday Reminders</Button>
        </div>
      )}

      {showForm && <CampaignFormDrawer onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); queryClient.invalidateQueries({ queryKey: ['campaigns'] }); }} />}
    </div>
  );
};

export default CRMAndMarketing;
