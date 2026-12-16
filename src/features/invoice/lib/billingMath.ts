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
  taxExclusive?: boolean;
  roundOff?: number;
}) {
  const { lines, isInterState = false, taxExclusive = false, roundOff = 0 } = params;

  let subtotalRaw = 0;
  let cgstRaw = 0;
  let sgstRaw = 0;
  let igstRaw = 0;
  let preLoyaltyRaw = 0;

  for (const l of lines) {
    const gross = round2(l.rate * l.quantity);
    let taxable: number;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (taxExclusive) {
      taxable = round2(gross * (1 - (l.discountPct || 0) / 100));
      cgst = isInterState ? 0 : round2((taxable * l.gstPercent) / 200);
      sgst = isInterState ? 0 : round2((taxable * l.gstPercent) / 200);
      igst = isInterState ? round2((taxable * l.gstPercent) / 100) : 0;
    } else {
      const effectiveInclusive = Math.min(gross, round2(gross * (1 - (l.discountPct || 0) / 100)));
      taxable = round2(effectiveInclusive / (1 + l.gstPercent / 100));
      const totalGst = round2(effectiveInclusive - taxable);
      if (isInterState) {
        igst = totalGst;
      } else {
        cgst = round2(totalGst / 2);
        sgst = round2(totalGst - cgst);
      }
    }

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
  const discountTotal = taxExclusive
    ? round2(subtotal + gstTotal - preLoyaltyTotal)
    : round2(subtotal - preLoyaltyTotal);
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
