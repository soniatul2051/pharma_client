import { apiClient, unwrap, type PaginatedResult } from '@/shared/lib/apiClient';

export interface ActivityLogEntry {
  _id: string;
  userId: { _id: string; name: string; role: string } | string;
  userRole?: string;
  action: string; // create | update | delete
  resource: string;
  method: string;
  path: string;
  statusCode: number;
  createdAt: string;
}

export const listActivityLogs = (params: { resource?: string; action?: string; page?: number; limit?: number }) =>
  unwrap<PaginatedResult<ActivityLogEntry>>(apiClient.get('/activity-logs', { params }));
