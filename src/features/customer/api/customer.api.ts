import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Customer, LedgerEntry, PaginatedResult, Address, InsurancePolicy } from '@/shared/types';

export interface ListCustomersParams {
  search?: string;
  page?: number;
  limit?: number;
}

export const listCustomers = (params: ListCustomersParams) =>
  unwrap<PaginatedResult<Customer>>(apiClient.get('/customers', { params }));

export const getCustomer = (id: string) => unwrap<Customer>(apiClient.get(`/customers/${id}`));

export const getCustomerLedger = (id: string) => unwrap<LedgerEntry[]>(apiClient.get(`/customers/${id}/ledger`));

export const getPendingDues = (sortBy: 'amount' | 'age' = 'amount') =>
  unwrap<Customer[]>(apiClient.get('/customers/pending-dues', { params: { sortBy } }));

export interface CreateCustomerInput {
  name: string;
  phone: string;
  email?: string;
  address?: Address;
  doctorId?: string;
  dob?: string;
  anniversaryDate?: string;
  tags?: string[];
  referralCode?: string;
}

export const createCustomer = (payload: CreateCustomerInput) =>
  unwrap<Customer>(apiClient.post('/customers', payload));

export interface UpdateCustomerInput {
  name?: string;
  email?: string;
  address?: Address;
  doctorId?: string;
  dob?: string;
  anniversaryDate?: string;
  tags?: string[];
  isActive?: boolean;
  insurancePolicy?: InsurancePolicy;
}

export const updateCustomer = (id: string, payload: UpdateCustomerInput) =>
  unwrap<Customer>(apiClient.patch(`/customers/${id}`, payload));
