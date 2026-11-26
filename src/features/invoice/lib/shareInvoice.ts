import type { Invoice } from '@/shared/types';

export function formatInr(value: number): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('Invoice amount is unavailable.');
  }
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Formats a customer phone number with country code for wa.me links.
 * 10-digit Indian mobile numbers are prefixed with `91`.
 */
export function formatWhatsAppPhone(phone?: string | null): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppInvoiceMessage(params: {
  invoice: Pick<Invoice, 'invNo' | 'createdAt' | 'grandTotal' | 'paidAmount' | 'dueAmount' | 'status'>;
  customerName?: string | null;
  pharmacyName?: string | null;
  shareUrl: string;
}): string {
  const { invoice, customerName, pharmacyName, shareUrl } = params;
  if (typeof invoice.grandTotal !== 'number' || !Number.isFinite(invoice.grandTotal)) {
    throw new Error('Persisted invoice total is missing.');
  }

  const invNo = invoice.invNo || '—';
  const dateStr = invoice.createdAt
    ? new Date(invoice.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  const paid = typeof invoice.paidAmount === 'number' ? invoice.paidAmount : 0;
  const due =
    typeof invoice.dueAmount === 'number'
      ? invoice.dueAmount
      : Math.max(0, invoice.grandTotal - paid);

  const lines = [
    `Hello ${customerName?.trim() || 'Valued Customer'},`,
    '',
    `Thank you for shopping with ${pharmacyName?.trim() || 'our pharmacy'}.`,
    '',
    `Invoice No: ${invNo}`,
    ...(dateStr ? [`Date: ${dateStr}`] : []),
    '',
    `Total Amount: ${formatInr(invoice.grandTotal)}`,
    `Paid Amount: ${formatInr(paid)}`,
    `Balance Due: ${formatInr(due)}`,
    '',
    'View and download your invoice:',
    shareUrl,
    '',
    'Thank you for your business!',
  ];

  return lines.join('\n');
}

export function openWhatsAppShare(params: { phone?: string | null; message: string }): void {
  const cleanPhone = formatWhatsAppPhone(params.phone);
  const encodedText = encodeURIComponent(params.message);
  const url = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}
