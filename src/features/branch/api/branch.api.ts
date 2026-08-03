import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Branch, BranchType, Address } from '@/shared/types';

export const listBranches = () => unwrap<Branch[]>(apiClient.get('/branches'));

export const getBranch = (id: string) => unwrap<Branch>(apiClient.get(`/branches/${id}`));

export interface CreateBranchInput {
  name: string;
  type?: BranchType;
  gstin?: string;
  drugLicenseNo?: string;
  drugLicenseExpiry?: string;
  shopLicenseExpiry?: string;
  address?: Address;
  phone?: string;
}

export const createBranch = (payload: CreateBranchInput) => unwrap<Branch>(apiClient.post('/branches', payload));

export const updateBranch = (id: string, payload: Partial<CreateBranchInput> & { isActive?: boolean }) =>
  unwrap<Branch>(apiClient.patch(`/branches/${id}`, payload));
