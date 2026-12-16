import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { CustomerPayment, PaymentMode } from '@/shared/types';

export const listCustomerPayments = (customerId: string) =>
  unwrap<CustomerPayment[]>(apiClient.get(`/payments/customer/${customerId}`));

export interface RecordPaymentInput {
  customerId: string;
  amount: number;
  mode: PaymentMode;
  note?: string;
  invoiceId?: string;
}

export const recordPayment = (payload: RecordPaymentInput, idempotencyKey?: string) =>
  unwrap<CustomerPayment>(
    apiClient.post('/payments', payload, {
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    }),
  );
