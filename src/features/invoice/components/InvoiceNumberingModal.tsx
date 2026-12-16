import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as invoiceApi from '../api/invoice.api';

/**
 * Configure the invoice number format (prefix + zero-padding). This edits the
 * stored numbering sequence's format only — the running counter is never
 * changed here, and invoice creation is untouched, so new invoices simply pick
 * up the new format while existing numbers stay as they are.
 */
export const InvoiceNumberingModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['invoice-numbering'], queryFn: invoiceApi.getInvoiceNumbering });
  const [prefix, setPrefix] = useState('INV');
  const [padding, setPadding] = useState(4);

  useEffect(() => {
    if (data) {
      setPrefix(data.prefixCode);
      setPadding(data.padding);
    }
  }, [data]);

  const nextNumber = (data?.startingNumber ?? 1) + (data?.currentCount ?? 0);
  const clampedPadding = Math.min(Math.max(padding || 1, 1), 10);
  const preview = `${(prefix || 'INV').toUpperCase()}${String(nextNumber).padStart(clampedPadding, '0')}`;

  const save = useMutation({
    mutationFn: () => invoiceApi.updateInvoiceNumbering({ prefixCode: prefix.trim().toUpperCase(), padding }),
    onSuccess: () => {
      toast.success('Invoice numbering updated — applies to new invoices.');
      queryClient.invalidateQueries({ queryKey: ['invoice-numbering'] });
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not update invoice numbering.')),
  });

  const handleSave = () => {
    if (!prefix.trim()) return toast.error('Enter an invoice prefix.');
    if (padding < 1 || padding > 10) return toast.error('Padding must be between 1 and 10 digits.');
    save.mutate();
  };

  return (
    <Modal
      title="Invoice Numbering"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={save.isPending} disabled={isLoading}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-slate-500">
          Set the prefix and zero-padding for your invoice numbers. Changes apply to <strong>new</strong> invoices only —
          existing invoice numbers are never altered.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Prefix" required hint="e.g. INV, GST, BILL">
            <Input value={prefix} maxLength={10} placeholder="INV" onChange={(e) => setPrefix(e.target.value.toUpperCase())} />
          </FormField>
          <FormField label="Number padding" hint="Digits (1–10)">
            <Input type="number" min={1} max={10} value={padding} onChange={(e) => setPadding(Number(e.target.value))} />
          </FormField>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">Next invoice will look like</div>
          <div className="text-lg font-extrabold text-slate-800">{isLoading ? '…' : preview}</div>
        </div>
      </div>
    </Modal>
  );
};

export default InvoiceNumberingModal;
