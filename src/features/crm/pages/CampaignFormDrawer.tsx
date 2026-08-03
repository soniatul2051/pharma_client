import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { NotificationChannel } from '@/shared/types';
import * as crmApi from '../api/crm.api';

const CHANNEL_LABELS: Record<NotificationChannel, string> = {
  [NotificationChannel.SMS]: 'SMS',
  [NotificationChannel.WHATSAPP]: 'WhatsApp',
  [NotificationChannel.EMAIL]: 'Email',
};

export const CampaignFormDrawer: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const [name, setName] = useState('');
  const [channel, setChannel] = useState<NotificationChannel>(NotificationChannel.SMS);
  const [message, setMessage] = useState('');
  const [minSpend, setMinSpend] = useState('');
  const [minOrders, setMinOrders] = useState('');
  const [tag, setTag] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await crmApi.createCampaign({
        name,
        channel,
        message,
        segmentFilter: {
          minSpend: minSpend ? Number(minSpend) : undefined,
          minOrders: minOrders ? Number(minOrders) : undefined,
          tag: tag || undefined,
        },
      });
      toast.success('Campaign created as draft');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create campaign.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title="New Campaign"
      subtitle="Created as a draft — dispatch it separately once ready"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Create Campaign</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Campaign Name" required>
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Monsoon Health Camp" />
        </FormField>
        <FormField label="Channel" required>
          <Select value={channel} onChange={(e) => setChannel(e.target.value as NotificationChannel)}>
            {Object.values(NotificationChannel).map((c) => <option key={c} value={c}>{CHANNEL_LABELS[c]}</option>)}
          </Select>
        </FormField>
        <FormField label="Message" required>
          <Textarea required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Get 10% off on all vitamins this week!" />
        </FormField>

        <div className="pt-1">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Target Segment (optional)</p>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Min. Total Spent">
              <Input type="number" min={0} value={minSpend} onChange={(e) => setMinSpend(e.target.value)} placeholder="1000" />
            </FormField>
            <FormField label="Min. Orders">
              <Input type="number" min={0} value={minOrders} onChange={(e) => setMinOrders(e.target.value)} placeholder="3" />
            </FormField>
          </div>
          <FormField label="Tag">
            <Input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="vip" />
          </FormField>
        </div>
      </form>
    </Drawer>
  );
};

export default CampaignFormDrawer;
