import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { SupportTicket, TicketCategory, TicketStatus } from '@/shared/types';

export const listSupportTickets = (params: { status?: TicketStatus; mine?: boolean } = {}) =>
  unwrap<SupportTicket[]>(apiClient.get('/notifications/support-tickets', { params }));

export const createSupportTicket = (payload: { category: TicketCategory; description: string }) =>
  unwrap<SupportTicket>(apiClient.post('/notifications/support-tickets', payload));

export const updateSupportTicket = (id: string, payload: { status?: TicketStatus; assignedTo?: string; resolutionNote?: string }) =>
  unwrap<SupportTicket>(apiClient.patch(`/notifications/support-tickets/${id}`, payload));
