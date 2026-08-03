import { QRCodeSVG } from 'qrcode.react';

interface Props {
  upiId: string;
  payeeName: string;
  amount: number;
  invNo: string;
  size?: number;
  fgColor?: string;
  label?: string;
  labelColor?: string;
}

/** Scannable UPI "Scan to Pay" QR — encodes a standard `upi://pay` deep link
 *  so any UPI app can prefill payee, amount and a note from the invoice. */
export function InvoiceQr({ upiId, payeeName, amount, invNo, size = 74, fgColor = '#000', label = 'Scan to Pay', labelColor = '#6B7280' }: Props) {
  const upiLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Invoice ${invNo}`)}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <QRCodeSVG value={upiLink} size={size} fgColor={fgColor} bgColor="#fff" level="M" />
      <div style={{ fontSize: 8.5, color: labelColor, textAlign: 'center', lineHeight: 1.3 }}>
        {label}
        <br />
        {upiId}
      </div>
    </div>
  );
}

export default InvoiceQr;
