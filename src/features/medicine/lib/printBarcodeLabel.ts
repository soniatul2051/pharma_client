import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import JsBarcode from 'jsbarcode';
import { QRCodeSVG } from 'qrcode.react';

export type LabelCodeType = 'both' | 'barcode' | 'qr';
export type LabelPaperSize = 'a4' | 'thermal-40mm' | 'thermal-50mm' | 'thermal-58mm' | 'thermal-80mm' | 'custom';

export interface LabelData {
  businessName: string;
  medicineName: string;
  unit: string;
  barcode: string;
  mrp?: number;
  copies: number;
  codeType: LabelCodeType;
  paperSize: LabelPaperSize;
  // Only used when paperSize === 'custom'. Height is optional — omit it to let
  // the roll advance to fit content (same as the fixed presets do).
  customWidthMm?: number;
  customHeightMm?: number;
}

const THERMAL_WIDTH_MM: Record<Exclude<LabelPaperSize, 'a4' | 'custom'>, number> = {
  'thermal-40mm': 40,
  'thermal-50mm': 50,
  'thermal-58mm': 58,
  'thermal-80mm': 80,
};

function thermalWidthMm(paperSize: LabelPaperSize, customWidthMm?: number): number {
  if (paperSize === 'custom') return Math.max(20, customWidthMm ?? 50);
  if (paperSize === 'a4') return 50; // unused — a4 has its own fixed layout
  return THERMAL_WIDTH_MM[paperSize];
}

/** Barcode/QR are drawn at a fixed pixel size, so scale them with the label
 *  width — a 40mm roll and an 80mm roll shouldn't print the same size code. */
function labelScale(paperSize: LabelPaperSize, customWidthMm?: number): number {
  if (paperSize === 'a4') return 1;
  return Math.min(1.6, Math.max(0.75, thermalWidthMm(paperSize, customWidthMm) / 50));
}

function thermalFontSizesPx(widthMm: number) {
  if (widthMm <= 42) return { biz: 6, name: 7, mrp: 6 };
  if (widthMm <= 58) return { biz: 7, name: 8, mrp: 7 };
  return { biz: 9, name: 11, mrp: 9 };
}

/** A4: multi-column sheet meant for scissor-cut sticker paper.
 *  Thermal (presets or custom mm): single-column roll — each label is its own
 *  printed "page" so the printer advances and cuts between labels. */
const printCssFor = (paperSize: LabelPaperSize, customWidthMm?: number, customHeightMm?: number) => {
  if (paperSize === 'a4') {
    return `
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #e9ecf1; padding: 24px; font-family: Arial, sans-serif; }
  .sheet { display: flex; flex-wrap: wrap; gap: 8px; }
  .label {
    width: 190px; padding: 8px 10px; border: 1px dashed #999; border-radius: 4px;
    background: #fff; text-align: center; page-break-inside: avoid;
  }
  .label .biz { font-size: 9px; font-weight: 700; color: #333; }
  .label .name { font-size: 11px; font-weight: 700; margin: 2px 0; line-height: 1.25; }
  .label .mrp { font-size: 10px; color: #444; margin-bottom: 4px; }
  .label svg { max-width: 100%; }
  .codes { display: flex; align-items: center; justify-content: center; gap: 6px; }
  @media print {
    body { background: #fff; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .label { border: none; }
    @page { size: A4; margin: 10mm; }
  }
</style>
`.trim();
  }

  const widthMm = thermalWidthMm(paperSize, customWidthMm);
  const pageSize = paperSize === 'custom' && customHeightMm ? `${widthMm}mm ${customHeightMm}mm` : `${widthMm}mm auto`;
  const { biz, name, mrp } = thermalFontSizesPx(widthMm);

  return `
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #e9ecf1; padding: 8px; font-family: Arial, sans-serif; }
  .sheet { display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .label {
    width: ${widthMm}mm; padding: 2mm 1mm; border: 1px dashed #999;
    background: #fff; text-align: center;
  }
  .label .biz { font-size: ${biz}px; font-weight: 700; color: #333; }
  .label .name { font-size: ${name}px; font-weight: 700; margin: 1px 0; line-height: 1.2; }
  .label .mrp { font-size: ${mrp}px; color: #444; margin-bottom: 2px; }
  .label svg { max-width: 100%; }
  .codes { display: flex; align-items: center; justify-content: center; gap: 3px; }
  @media print {
    body { background: #fff; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .label { border: none; width: 100%; }
    .label:not(:last-child) { page-break-after: always; }
    @page { size: ${pageSize}; margin: 0; }
  }
</style>
`.trim();
};

/** react-barcode (and JsBarcode underneath it) draws by mutating a real SVG
 *  DOM node from componentDidMount — renderToStaticMarkup never runs that
 *  lifecycle, so going through the React wrapper here would print an empty
 *  <svg>. JsBarcode's core works on any DOM node directly, so we hand it a
 *  detached SVG element in the *live* document and read back the markup it drew. */
function renderBarcodeSvg(value: string, scale: number): string {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  JsBarcode(svg, value, {
    format: 'CODE128',
    width: +(1.3 * scale).toFixed(2),
    height: Math.round(34 * scale),
    fontSize: Math.round(10 * scale),
    margin: 0,
    displayValue: true,
  });
  return svg.outerHTML;
}

/** QRCodeSVG computes its path data synchronously during render (no imperative
 *  draw step), so it's safe to serialize with renderToStaticMarkup — same
 *  approach already proven by InvoiceQr.tsx in the invoice print pipeline. */
function renderQrSvg(value: string, scale: number): string {
  return renderToStaticMarkup(createElement(QRCodeSVG, { value, size: Math.round(46 * scale) }));
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Prints a sheet of scannable barcode + QR labels for a medicine — mirrors the
 *  popup-window pattern in printInvoice.ts (more reliable than in-tab window.print()
 *  for automation and for keeping the app's own UI unaffected by print CSS). */
export function printBarcodeLabel(data: LabelData) {
  const showBarcode = data.codeType !== 'qr';
  const showQr = data.codeType !== 'barcode';
  const scale = labelScale(data.paperSize, data.customWidthMm);
  const codesHtml = [showBarcode ? renderBarcodeSvg(data.barcode, scale) : '', showQr ? renderQrSvg(data.barcode, scale) : ''].join('');

  const safeBiz = escapeHtml(data.businessName);
  const safeName = escapeHtml(data.medicineName);
  const safeUnit = escapeHtml(data.unit);

  const labelHtml = `
    <div class="label">
      <div class="biz">${safeBiz}</div>
      <div class="name">${safeName}</div>
      <div class="mrp">${data.mrp != null ? `MRP ₹${data.mrp.toFixed(2)} / ${safeUnit}` : safeUnit}</div>
      <div class="codes">${codesHtml}</div>
    </div>
  `.trim();

  const sheetHtml = Array.from({ length: Math.max(1, data.copies) }).map(() => labelHtml).join('');

  const win = window.open('', 'print_barcode_label', 'height=800,width=700');
  if (!win) return;

  win.document.open();
  win.document.write(`<!DOCTYPE html><html><head><title>${safeName} — Label</title>${printCssFor(data.paperSize, data.customWidthMm, data.customHeightMm)}</head><body><div class="sheet">${sheetHtml}</div></body></html>`);
  win.document.close();
  win.focus();

  setTimeout(() => win.print(), 400);
}
