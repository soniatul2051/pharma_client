import React, { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { FormField, Textarea } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { Invoice } from '@/shared/types';
import * as invoiceApi from '../api/invoice.api';

interface Props {
  invoice: Invoice;
  onClose: () => void;
  onCancelled: () => void;
}

export const CancelInvoiceModal: React.FC<Props> = ({ invoice, onClose, onCancelled }) => {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError('A cancellation reason is required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await invoiceApi.cancelInvoice(invoice._id, reason.trim());
      toast.success('Invoice cancelled');
      onCancelled();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not cancel this invoice.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Cancel Invoice ${invoice.invNo ?? ''}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Back
          </Button>
          <Button variant="danger" size="sm" onClick={handleSubmit} loading={saving}>
            Cancel Invoice
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-slate-600">
          This restocks every item on the invoice and clears any outstanding due from the customer's ledger. Money already
          collected is left as history — refunding it is a manual step outside this system.
        </p>
        <FormField label="Reason" required>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Billed by mistake, customer returned everything" />
        </FormField>
        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      </div>
    </Modal>
  );
};

export default CancelInvoiceModal;
