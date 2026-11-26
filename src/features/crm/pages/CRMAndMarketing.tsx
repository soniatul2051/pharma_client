import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Megaphone, Star, Gift, Award, PieChart } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { FormField, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import type { Campaign, Feedback } from '@/shared/types';
import * as crmApi from '../api/crm.api';
import * as customerApi from '@/features/customer/api/customer.api';
import type { MedicineCategorySegmentRow } from '@/features/customer/api/customer.api';
import { CampaignFormDrawer } from './CampaignFormDrawer';

type Tab = 'campaigns' | 'feedback' | 'reminders' | 'loyalty' | 'segments';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const TIER_TONE: Record<string, 'slate' | 'indigo' | 'amber' | 'emerald'> = {
  bronze: 'slate',
  silver: 'indigo',
  gold: 'amber',
  platinum: 'emerald',
};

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

  const { data: loyaltyTiers, isLoading: loyaltyLoading } = useQuery({
    queryKey: ['loyalty-tiers'],
    queryFn: customerApi.getLoyaltyTiers,
    enabled: tab === 'loyalty',
  });

  const { data: categories } = useQuery({
    queryKey: ['purchased-categories'],
    queryFn: customerApi.getPurchasedCategories,
    enabled: tab === 'segments',
  });

  const [segmentCategory, setSegmentCategory] = useState('');
  const { data: segmentRows, isLoading: segmentLoading } = useQuery({
    queryKey: ['medicine-category-segment', segmentCategory],
    queryFn: () => customerApi.getMedicineCategorySegment(segmentCategory),
    enabled: tab === 'segments' && !!segmentCategory,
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
        actions={tab === 'campaigns' ? <Button icon={Plus} onClick={() => setShowForm(true)} className="w-full sm:w-auto">New Campaign</Button> : undefined}
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto hide-scrollbar">
        {([
          ['campaigns', 'Campaigns', Megaphone],
          ['feedback', 'Feedback', Star],
          ['reminders', 'Reminders', Gift],
          ['loyalty', 'Loyalty Tiers', Award],
          ['segments', 'Segments', PieChart],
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

      {tab === 'loyalty' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 max-w-2xl">
            Tiered loyalty program (FR-9.1): every customer's tier is derived live from their lifetime spend/order
            count — there's nothing to manually promote or demote. Higher tiers earn points faster; redemption stays
            flat at 1 point = ₹1 off for everyone.
          </p>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Tier', 'Qualifies at', 'Earn Rate', 'Active Customers'].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loyaltyLoading ? (
                    <tr><td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                  ) : (
                    (loyaltyTiers ?? []).map((t) => (
                      <tr key={t.tier} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3"><Badge tone={TIER_TONE[t.tier] ?? 'slate'}>{t.label}</Badge></td>
                        <td className="px-4 py-3 text-slate-600">{currency(t.minSpend)} lifetime spend, or {t.minOrders}+ orders</td>
                        <td className="px-4 py-3 font-semibold text-slate-700">1 point per ₹{t.rupeesPerPoint}</td>
                        <td className="px-4 py-3 text-slate-600">{t.customerCount}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'segments' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 max-w-2xl">
            Medicine-category segmentation (FR-9.2): find every customer who has purchased from a given category —
            e.g. "customers who buy diabetes medicines" — for targeted refill reminders or category-specific offers.
          </p>
          <div className="max-w-xs">
            <FormField label="Medicine Category">
              <Select value={segmentCategory} onChange={(e) => setSegmentCategory(e.target.value)}>
                <option value="">Select a category…</option>
                {(categories ?? []).map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </FormField>
          </div>

          {segmentCategory && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {['Customer', 'Phone', 'Purchases', 'Units', 'Spent on Category', 'Last Purchase'].map((h) => (
                        <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {segmentLoading ? (
                      <tr><td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                    ) : !segmentRows || segmentRows.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-10"><EmptyState title="No customers found" message="Nobody has purchased from this category yet." /></td></tr>
                    ) : (
                      segmentRows.map((r: MedicineCategorySegmentRow) => (
                        <tr key={r.customerId} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3 font-semibold text-slate-700">{r.name}</td>
                          <td className="px-4 py-3 text-slate-600">{r.phone}</td>
                          <td className="px-4 py-3 text-slate-600">{r.purchaseCount}</td>
                          <td className="px-4 py-3 text-slate-600">{r.totalQuantity}</td>
                          <td className="px-4 py-3 font-semibold text-slate-700">{currency(r.totalSpentOnCategory)}</td>
                          <td className="px-4 py-3 text-slate-500">{new Date(r.lastPurchaseDate).toLocaleDateString('en-IN')}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {showForm && <CampaignFormDrawer onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); queryClient.invalidateQueries({ queryKey: ['campaigns'] }); }} />}
    </div>
  );
};

export default CRMAndMarketing;
