import type { SampleInvoice } from '@/features/settings/business-setting/invoice-templates/sampleData';
import { PAYMENT_MODE_LABELS, type Business, type Invoice } from '@/shared/types';
import { amountInWords } from './numberToWords';

const formatAddress = (b: Business): string => {
  const a = b.address;
  if (!a) return '';
  return [a.addressLine, a.city, a.state, a.pinCode].filter(Boolean).join(', ');
};

const PAYMENT_STATUS_LABEL: Record<Invoice['status'], string> = {
  draft: 'HELD SALE',
  paid: 'PAID IN FULL',
  partial: 'PARTIALLY PAID',
  unpaid: 'UNPAID',
  cancelled: 'CANCELLED',
};

/** Maps a real Invoice (+ the business that issued it) into the shape every
 *  print template component expects. */
export function invoiceToTemplateData(
  invoice: Invoice,
  business: Business,
  customerFallback?: { name?: string; phone?: string } | null,
): SampleInvoice {
  const createdAt = new Date(invoice.createdAt);
  const populatedCustomer = typeof invoice.customerId === 'object' ? invoice.customerId : null;
  const customer = populatedCustomer ?? customerFallback ?? null;

  return {
    invNo: invoice.invNo ?? '—',
    date: createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    business: {
      name: business.businessName,
      tagline: '',
      address: formatAddress(business),
      phone: business.phone ?? '',
      gstin: business.gstin ?? '',
      drugLicenseRetail: business.drugLicenseNo ?? '',
      drugLicenseWholesale: '',
      upiId: business.bankDetails?.upiId ?? '',
      bankName: business.bankDetails?.bankName ?? '',
      accountHolderName: business.bankDetails?.accountHolderName ?? '',
      accountNumber: business.bankDetails?.accountNumber ?? '',
      ifscCode: business.bankDetails?.ifscCode ?? '',
    },
    customer: {
      name: customer?.name ?? 'Walk-in Customer',
      phone: customer?.phone ?? '',
      doctorRef: '',
    },
    cashier: '',
    paymentMode: invoice.paymentSplits.length > 0 ? invoice.paymentSplits.map((p) => PAYMENT_MODE_LABELS[p.mode]).join(' + ') : '—',
    paymentStatus: PAYMENT_STATUS_LABEL[invoice.status],
    items: invoice.items.map((it) => ({
      name: it.medicineName,
      batchNo: it.batchNo,
      expiry: it.expiryDate
        ? new Date(it.expiryDate).toLocaleDateString('en-IN', { month: '2-digit', year: '2-digit' })
        : '—',
      hsnCode: it.hsnCode ?? '—',
      quantity: it.quantity,
      rate: it.rate,
      discountPercent: it.discountPct,
      gstPercent: it.gstPercent,
      amount: it.lineTotal,
      freeQty: it.schemeName ?? '—',
      taxableValue: it.taxableValue,
      cgstAmount: it.cgstAmount,
      sgstAmount: it.sgstAmount,
      igstAmount: it.igstAmount,
    })),
    subtotal: invoice.subtotal,
    discountAmount: invoice.discountAmount + invoice.loyaltyDiscount,
    cgst: invoice.cgstTotal,
    sgst: invoice.sgstTotal,
    igst: invoice.igstTotal,
    isInterState: invoice.isInterState,
    roundOff: 0,
    grandTotal: invoice.grandTotal,
    paidAmount: invoice.paidAmount,
    dueAmount: invoice.dueAmount,
    amountInWords: amountInWords(invoice.grandTotal),
    terms: 'Medicines once sold will not be taken back or exchanged. Please check expiry date before use. Store as per label instructions.',
  };
}
