import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { BankAccount, BankAccountType, BankEntityModel, PaginatedResult } from '@/shared/types';

export interface BankAccountInput {
  accountHolderName?: string;
  accountNumber?: string;
  bankName?: string;
  ifscCode?: string;
  accountType?: BankAccountType;
  upiId?: string;
  isPrimary?: boolean;
}

export const listBankAccountsByEntity = (entityId: string, includeAccountNumber = false) =>
  unwrap<PaginatedResult<BankAccount>>(
    apiClient.get(`/banks/entity/${entityId}`, { params: { includeAccountNumber } }),
  );

export const createBankAccount = (payload: BankAccountInput & { entityId: string; entityModel: BankEntityModel }) =>
  unwrap<BankAccount>(apiClient.post('/banks', payload));

export const updateBankAccount = (id: string, payload: Partial<BankAccountInput> & { isActive?: boolean }) =>
  unwrap<BankAccount>(apiClient.patch(`/banks/${id}`, payload));

export const deleteBankAccount = (id: string) => unwrap<null>(apiClient.delete(`/banks/${id}`));
