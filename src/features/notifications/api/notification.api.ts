import { apiClient, unwrap } from '@/shared/lib/apiClient';

export interface InAppNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export const listMyNotifications = (unreadOnly = false) =>
  unwrap<InAppNotification[]>(apiClient.get('/notifications', { params: unreadOnly ? { unreadOnly: 'true' } : {} }));

export const markNotificationRead = (id: string) =>
  unwrap<InAppNotification>(apiClient.patch(`/notifications/${id}/read`));
