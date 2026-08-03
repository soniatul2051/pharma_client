import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Expense, ExpenseCategory, PaginatedResult } from '@/shared/types';

export const listExpenses = (params: { branchId?: string; category?: ExpenseCategory; from?: string; to?: string; page?: number; limit?: number }) =>
  unwrap<PaginatedResult<Expense>>(apiClient.get('/expenses', { params }));

export interface CreateExpenseInput {
  branchId: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date?: string;
}

export const createExpense = (payload: CreateExpenseInput) => unwrap<Expense>(apiClient.post('/expenses', payload));
