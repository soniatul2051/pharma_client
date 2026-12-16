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

export interface SendResult {
  channel: 'sms' | 'whatsapp' | 'email';
  to: string;
  status: 'sent' | 'failed';
  error?: string;
}

// FR-18.2: send a bill/receipt copy via the configured SMS/WhatsApp/email provider.
export const sendReceipt = (invoiceId: string, channel: 'sms' | 'whatsapp' | 'email') =>
  unwrap<SendResult>(apiClient.post('/notifications/send-receipt', { invoiceId, channel }));

export const dispatchLowStockAlerts = (branchId?: string) =>
  unwrap<{ alerted: number; itemCount: number }>(apiClient.post('/notifications/alerts/low-stock', {}, { params: branchId ? { branchId } : {} }));

export const dispatchExpiryAlerts = (branchId?: string) =>
  unwrap<{ alerted: number; itemCount: number }>(apiClient.post('/notifications/alerts/expiry', {}, { params: branchId ? { branchId } : {} }));

// FR-8.5/FR-18.3: dispatch SMS payment-due reminders to every customer with an
// outstanding balance. Backend endpoint + daily cron already exist; this is the
// manual on-demand trigger for the Customers → Pending Dues screen.
export const sendPaymentDueReminders = () =>
  unwrap<{ customersNotified: number }>(apiClient.post('/notifications/reminders/payment-due'));
