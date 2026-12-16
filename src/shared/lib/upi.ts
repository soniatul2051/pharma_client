/**
 * FR-8.6 / PI-16 — UPI "pay now" line for payment-due reminders.
 * Same rules as backend/src/utils/upiLink.ts and mobile/src/lib/upi.ts; keep
 * the three in step. WhatsApp shows `upi://` links as plain text, so the line
 * also spells out the UPI ID for the customer to type or copy.
 */
const UPI_ID_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
const MAX_NOTE_LENGTH = 50;

export const isValidUpiId = (upiId?: string | null): upiId is string =>
  typeof upiId === 'string' && UPI_ID_RE.test(upiId.trim());

const enc = (v: string) => encodeURIComponent(v).replace(/%40/g, '@');

export function buildUpiPayLink(p: { upiId: string; payeeName: string; amount: number; note?: string }): string {
  const parts = [
    `pa=${enc(p.upiId.trim())}`,
    `pn=${enc(p.payeeName.trim())}`,
    `am=${(Math.round(p.amount * 100) / 100).toFixed(2)}`,
    'cu=INR',
  ];
  const note = p.note?.trim().slice(0, MAX_NOTE_LENGTH);
  if (note) parts.push(`tn=${enc(note)}`);
  return `upi://pay?${parts.join('&')}`;
}

/** The line to add to a reminder, or '' without a usable UPI ID or amount. */
export function buildUpiReminderLine(p: { upiId?: string | null; payeeName: string; amount: number; note?: string }): string {
  if (!isValidUpiId(p.upiId) || !(p.amount > 0)) return '';
  const amount = Math.round(p.amount * 100) / 100;
  const rupees = `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return `Pay ${rupees} by UPI to ${p.upiId.trim()}: ${buildUpiPayLink({ upiId: p.upiId, payeeName: p.payeeName, amount, note: p.note })}`;
}
