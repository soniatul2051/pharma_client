import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { CustomerType } from '@/shared/types';

export const listCustomerTypes = () => unwrap<CustomerType[]>(apiClient.get('/customer-types'));

export const createCustomerType = (payload: { name: string; description?: string }) =>
  unwrap<CustomerType>(apiClient.post('/customer-types', payload));
