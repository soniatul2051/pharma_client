import React, { useRef, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { PaymentMode, PAYMENT_MODE_LABELS, type Invoice } from '@/shared/types';
import * as paymentApi from '@/features/customer/api/payment.api';
import { generateIdempotencyKey } from '@/shared/lib/offlineQueue';
import { refId } from '@/shared/lib/refs';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

interface Props {
  invoice: Invoice;
  onClose: () => void;
  onCollected: () => void;
}

export const CollectInvoicePaymentModal: React.FC<Props> = ({ invoice, onClose, onCollected }) => {
  const [amount, setAmount] = useState(invoice.dueAmount);
  const [mode, setMode] = useState<PaymentMode>(PaymentMode.CASH);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const idempotencyKeyRef = useRef<string | null>(null);

  const customerId = invoice.customerId ? refId(invoice.customerId) : undefined;

  const handleSubmit = async () => {
    if (!customerId) {
      setError('This invoice has no linked customer to collect payment against.');
      return;
    }
    if (amount <= 0 || amount > invoice.dueAmount) {
      setError(`Enter an amount between ₹0.01 and ${currency(invoice.dueAmount)}.`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = generateIdempotencyKey();
      }
      await paymentApi.recordPayment(
        { customerId, amount, mode, invoiceId: invoice._id, note: `Collected against invoice ${invoice.invNo ?? ''}` },
        idempotencyKeyRef.current,
      );
      idempotencyKeyRef.current = null;
      toast.success('Payment recorded');
      onCollected();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not record this payment.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Collect Payment — ${invoice.invNo ?? ''}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>
            Record Payment
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex justify-between text-sm bg-slate-50 rounded-xl p-3">
          <span className="text-slate-500">Outstanding Due</span>
          <span className="font-bold text-rose-600">{currency(invoice.dueAmount)}</span>
        </div>
        <FormField label="Amount">
          <Input type="number" min={0.01} max={invoice.dueAmount} step={0.01} value={amount} onChange={(e) => { idempotencyKeyRef.current = null; setAmount(Number(e.target.value)); }} />
        </FormField>
        <FormField label="Payment Mode">
          <Select value={mode} onChange={(e) => setMode(e.target.value as PaymentMode)}>
            {Object.values(PaymentMode).map((m) => (
              <option key={m} value={m}>
                {PAYMENT_MODE_LABELS[m]}
              </option>
            ))}
          </Select>
        </FormField>
        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      </div>
    </Modal>
  );
};

export default CollectInvoicePaymentModal;
