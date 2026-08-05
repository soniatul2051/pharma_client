import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { User, Role } from '@/shared/types';

export const listUsers = () => unwrap<User[]>(apiClient.get('/users'));

export const getUser = (id: string) => unwrap<User>(apiClient.get(`/users/${id}`));

export interface CreateUserInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: Role;
  branchIds: string[];
  joiningDate?: string;
  salaryStructure?: { basic: number; hra: number; allowances: number; deductions: number };
}

export const createUser = (payload: CreateUserInput) => unwrap<User>(apiClient.post('/users', payload));

export const updateUser = (
  id: string,
  payload: Partial<{
    name: string;
    email: string;
    role: Role;
    branchIds: string[];
    isActive: boolean;
    twoFactorEnabled: boolean;
    joiningDate: string;
    salaryStructure: { basic: number; hra: number; allowances: number; deductions: number };
  }>,
) => unwrap<User>(apiClient.patch(`/users/${id}`, payload));

export const deactivateUser = (id: string) => unwrap<User>(apiClient.patch(`/users/${id}/deactivate`));

export const resetUserPassword = (id: string, newPassword: string) =>
  unwrap<null>(apiClient.patch(`/users/${id}/reset-password`, { newPassword }));

export const switchActiveBranch = (branchId: string) =>
  unwrap<User>(apiClient.patch('/users/me/active-branch', { branchId }));
