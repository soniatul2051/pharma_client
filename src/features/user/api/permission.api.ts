import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Role } from '@/shared/types';

export interface ResourcePermission {
  resource: string;
  actions: string[];
}

export interface PermissionDoc {
  _id: string;
  userId: string;
  businessId: string;
  role: Role;
  isActive: boolean;
  permissions: ResourcePermission[];
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export const getPermissionForUser = (userId: string) =>
  unwrap<PermissionDoc | null>(apiClient.get(`/permissions/employee/${userId}`));

export const createPermission = (payload: { userId: string; role?: Role; permissions?: ResourcePermission[] }) =>
  unwrap<PermissionDoc>(apiClient.post('/permissions', payload));

export const updatePermission = (id: string, payload: Partial<{ permissions: ResourcePermission[]; isActive: boolean }>) =>
  unwrap<PermissionDoc>(apiClient.patch(`/permissions/${id}`, payload));

export const togglePermissionActive = (id: string) =>
  unwrap<PermissionDoc>(apiClient.patch(`/permissions/${id}/toggle`));

export const applyDefaultPermissions = (userId: string, role: Role) =>
  unwrap<PermissionDoc>(apiClient.post(`/permissions/employee/${userId}/apply-defaults`, { role }));
