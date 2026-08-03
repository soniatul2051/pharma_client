import type { SampleInvoice } from './sampleData';

interface Props {
  business: SampleInvoice['business'];
  labelColor?: string;
  valueColor?: string;
  fontSize?: number;
}

/** Bank transfer details block — shown alongside the "Scan to Pay" QR so a
 *  customer/wholesale buyer can also settle by NEFT/RTGS/IMPS. */
export function InvoiceBankDetails({ business, labelColor = '#8a97a3', valueColor = '#333', fontSize = 9.5 }: Props) {
  return (
    <div style={{ fontSize, color: valueColor, lineHeight: 1.6 }}>
      <div style={{ fontSize: fontSize - 1, textTransform: 'uppercase', letterSpacing: 0.06, color: labelColor, marginBottom: 2 }}>Bank Details</div>
      <div>{business.bankName}</div>
      <div>A/C: {business.accountHolderName}</div>
      <div>A/C No: {business.accountNumber} &nbsp;·&nbsp; IFSC: {business.ifscCode}</div>
    </div>
  );
}

export default InvoiceBankDetails;
