import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Campaign, CampaignSegmentFilter, Feedback, NotificationChannel } from '@/shared/types';

export const listCampaigns = () => unwrap<Campaign[]>(apiClient.get('/crm/campaigns'));

export interface CreateCampaignInput {
  name: string;
  channel: NotificationChannel;
  message: string;
  segmentFilter?: CampaignSegmentFilter;
}

export const createCampaign = (payload: CreateCampaignInput) => unwrap<Campaign>(apiClient.post('/crm/campaigns', payload));

export const dispatchCampaign = (id: string) => unwrap<Campaign>(apiClient.post(`/crm/campaigns/${id}/dispatch`));

export const listFeedback = (customerId?: string) =>
  unwrap<Feedback[]>(apiClient.get('/crm/feedback', { params: customerId ? { customerId } : {} }));

export const dispatchBirthdayReminders = () =>
  unwrap<{ customersMatched: number }>(apiClient.post('/crm/reminders/birthdays'));
