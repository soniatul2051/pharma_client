import type { Batch } from '@/shared/types';

export const round2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * Picks the next usable FEFO batch matching backend `deductStockFEFOBulk` rules:
 * non-expired, non-recalled, non-excursion, quantity > 0, earliest expiry first.
 */
export function pickFefoPreviewBatch(batches: Batch[]): Batch | undefined {
  const now = new Date();
  return [...batches]
    .filter(
      (b) =>
        b.quantity > 0 &&
        !b.isTemperatureExcursion &&
        !b.isRecalled &&
        new Date(b.expiryDate) >= now,
    )
    .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())[0];
}

export interface PreviewLineInput {
  rate: number;
  quantity: number;
  discountPct: number;
  gstPercent: number;
}

/**
 * Mirrors backend `invoice.service.ts` (`processItems` + `finalizeTotals`)
 * line-for-line so POS grand total & auto-filled payment match the server to the paisa.
 */
export function computeBillingPreview(params: {
  lines: PreviewLineInput[];
  isInterState?: boolean;
  roundOff?: number;
}) {
  const { lines, isInterState = false, roundOff = 0 } = params;

  let subtotalRaw = 0;
  let cgstRaw = 0;
  let sgstRaw = 0;
  let igstRaw = 0;
  let preLoyaltyRaw = 0;

  for (const l of lines) {
    const gross = l.rate * l.quantity;
    const taxable = round2(gross * (1 - (l.discountPct || 0) / 100));
    const cgst = isInterState ? 0 : round2((taxable * l.gstPercent) / 200);
    const sgst = isInterState ? 0 : round2((taxable * l.gstPercent) / 200);
    const igst = isInterState ? round2((taxable * l.gstPercent) / 100) : 0;
    const lineTotal = round2(taxable + cgst + sgst + igst);

    subtotalRaw += gross;
    cgstRaw += cgst;
    sgstRaw += sgst;
    igstRaw += igst;
    preLoyaltyRaw += lineTotal;
  }

  const subtotal = round2(subtotalRaw);
  const cgstTotal = round2(cgstRaw);
  const sgstTotal = round2(sgstRaw);
  const igstTotal = round2(igstRaw);
  const gstTotal = round2(cgstTotal + sgstTotal + igstTotal);
  const preLoyaltyTotal = round2(preLoyaltyRaw);
  const discountTotal = round2(subtotal + gstTotal - preLoyaltyTotal);
  const grandTotal = round2(preLoyaltyTotal + roundOff);

  return {
    subtotal,
    discountTotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    gstTotal,
    preLoyaltyTotal,
    grandTotal,
  };
}
