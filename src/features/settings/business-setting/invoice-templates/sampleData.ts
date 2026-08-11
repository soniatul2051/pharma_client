export interface SampleInvoiceItem {
  name: string;
  batchNo: string;
  expiry: string;
  hsnCode: string;
  quantity: number;
  rate: number;
  discountPercent: number;
  gstPercent: number;
  amount: number;
  isRx?: boolean;
  // Wholesale-only fields — MRP vs. the trade (distributor) rate, plus a
  // scheme/quantity discount on top of the usual line discount.
  mrp?: number;
  tradeRate?: number;
  schemePercent?: number;
  // Distributor-bill-only fields — bonus/free units on the pack (e.g. "10+1")
  // and the pack/case size (e.g. "10X10"), plus the per-line tax breakup used
  // by the GST-slab summary table on WholesaleGstSlab.
  freeQty?: string;
  packSize?: string;
  taxableValue?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
}

export interface SampleInvoice {
  invNo: string;
  date: string;
  time: string;
  business: {
    name: string;
    tagline: string;
    address: string;
    phone: string;
    gstin: string;
    drugLicenseRetail: string;
    drugLicenseWholesale: string;
    upiId: string;
    bankName: string;
    accountHolderName: string;
    accountNumber: string;
    ifscCode: string;
  };
  customer: {
    name: string;
    phone: string;
    doctorRef: string;
    // Wholesale-only — the buying retailer/pharmacy's own GSTIN and address.
    gstin?: string;
    address?: string;
  };
  cashier: string;
  paymentMode: string;
  paymentStatus: string;
  items: SampleInvoiceItem[];
  subtotal: number;
  discountAmount: number;
  // Intra-state sales carry cgst+sgst (igst 0); inter-state sales carry igst
  // (cgst/sgst 0) — isInterState picks which row(s) a template renders.
  cgst: number;
  sgst: number;
  igst: number;
  isInterState: boolean;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  amountInWords: string;
  terms: string;
}

export const SAMPLE_INVOICE: SampleInvoice = {
  invNo: 'INV-2026-00587',
  date: '03 Aug 2026',
  time: '11:42 AM',
  business: {
    name: 'Sunrise Medical & General Store',
    tagline: 'Trusted Neighbourhood Pharmacy Since 2005',
    address: '12, Gandhi Road, Near City Hospital, Lucknow, UP 226001',
    phone: '+91 98765 43210',
    gstin: '09ABCDE1234F1Z5',
    drugLicenseRetail: 'UP-LU-2024-00123',
    drugLicenseWholesale: 'UP-LU-2024-00124',
    upiId: 'sunrisemedical@hdfcbank',
    bankName: 'HDFC Bank, Gandhi Road Branch',
    accountHolderName: 'Sunrise Medical & General Store',
    accountNumber: '50200012345678',
    ifscCode: 'HDFC0001234',
  },
  customer: {
    name: 'Anita Verma',
    phone: '91234 56780',
    doctorRef: 'Dr. S. Khanna',
    gstin: '09BXYZP5678Q1Z8',
    address: 'City Care Pharmacy, Station Road, Lucknow, UP 226003',
  },
  cashier: 'Ramesh',
  paymentMode: 'UPI',
  paymentStatus: 'PAID IN FULL',
  items: [
    { name: 'Paracetamol 500mg Tab (Strip of 10)', batchNo: 'B4521', expiry: '08/27', hsnCode: '3004', quantity: 2, rate: 28.0, discountPercent: 5, gstPercent: 12, amount: 59.58, mrp: 32.0, tradeRate: 24.5, schemePercent: 3, freeQty: '10+1', packSize: '10X10', taxableValue: 53.2, cgstAmount: 3.19, sgstAmount: 3.19 },
    { name: 'Amoxicillin 250mg Cap (Strip of 10)', batchNo: 'A1187', expiry: '03/27', hsnCode: '3004', quantity: 1, rate: 78.0, discountPercent: 5, gstPercent: 12, amount: 83.0, isRx: true, mrp: 88.0, tradeRate: 68.0, schemePercent: 2, freeQty: '—', packSize: '10X10', taxableValue: 74.1, cgstAmount: 4.45, sgstAmount: 4.45 },
    { name: 'Cetirizine 10mg Tab (Strip of 10)', batchNo: 'C9012', expiry: '11/26', hsnCode: '3004', quantity: 1, rate: 19.0, discountPercent: 5, gstPercent: 12, amount: 20.21, mrp: 22.0, tradeRate: 16.5, schemePercent: 0, freeQty: '—', packSize: '10X15', taxableValue: 18.05, cgstAmount: 1.08, sgstAmount: 1.08 },
    { name: 'ORS Rehydration Sachet', batchNo: 'O3345', expiry: '06/27', hsnCode: '3004', quantity: 3, rate: 18.0, discountPercent: 0, gstPercent: 5, amount: 56.7, mrp: 20.0, tradeRate: 15.5, schemePercent: 5, freeQty: '5+1', packSize: '1 PIC', taxableValue: 54.0, cgstAmount: 1.35, sgstAmount: 1.35 },
    { name: 'Vitamin D3 60K Cap (Strip of 4)', batchNo: 'V7788', expiry: '01/28', hsnCode: '3004', quantity: 1, rate: 99.0, discountPercent: 5, gstPercent: 12, amount: 105.33, mrp: 112.0, tradeRate: 86.0, schemePercent: 3, freeQty: '—', packSize: '4X10', taxableValue: 94.05, cgstAmount: 5.64, sgstAmount: 5.64 },
  ],
  subtotal: 306.0,
  discountAmount: 12.6,
  cgst: 15.71,
  sgst: 15.71,
  igst: 0,
  isInterState: false,
  roundOff: 0.18,
  grandTotal: 325.0,
  paidAmount: 325.0,
  dueAmount: 0,
  amountInWords: 'Three Hundred Twenty-Five Rupees Only',
  terms: 'Medicines once sold will not be taken back or exchanged. Please check expiry date before use. Store as per label instructions.',
};

export const r = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Badge color for a printed invoice's paymentStatus label — templates must
 *  key off the real status, never hardcode a "PAID" look. */
export const statusTone = (status: string): { bg: string; fg: string } => {
  switch (status) {
    case 'PAID IN FULL':
      return { bg: '#e8f5e9', fg: '#2e7d32' };
    case 'PARTIALLY PAID':
      return { bg: '#fff3e0', fg: '#b45f06' };
    case 'UNPAID':
    case 'CANCELLED':
      return { bg: '#fdecea', fg: '#c0392b' };
    default:
      return { bg: '#eef1f5', fg: '#555' };
  }
};
