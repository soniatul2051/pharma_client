import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import JsBarcode from 'jsbarcode';
import { QRCodeSVG } from 'qrcode.react';

export type LabelCodeType = 'both' | 'barcode' | 'qr';

export interface LabelData {
  businessName: string;
  medicineName: string;
  unit: string;
  barcode: string;
  mrp?: number;
  copies: number;
  codeType: LabelCodeType;
}

const printCss = `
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

/** react-barcode (and JsBarcode underneath it) draws by mutating a real SVG
 *  DOM node from componentDidMount — renderToStaticMarkup never runs that
 *  lifecycle, so going through the React wrapper here would print an empty
 *  <svg>. JsBarcode's core works on any DOM node directly, so we hand it a
 *  detached SVG element in the *live* document and read back the markup it drew. */
function renderBarcodeSvg(value: string): string {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  JsBarcode(svg, value, { format: 'CODE128', width: 1.3, height: 34, fontSize: 10, margin: 0, displayValue: true });
  return svg.outerHTML;
}

/** QRCodeSVG computes its path data synchronously during render (no imperative
 *  draw step), so it's safe to serialize with renderToStaticMarkup — same
 *  approach already proven by InvoiceQr.tsx in the invoice print pipeline. */
function renderQrSvg(value: string): string {
  return renderToStaticMarkup(createElement(QRCodeSVG, { value, size: 46 }));
}

/** Prints a sheet of scannable barcode + QR labels for a medicine — mirrors the
 *  popup-window pattern in printInvoice.ts (more reliable than in-tab window.print()
 *  for automation and for keeping the app's own UI unaffected by print CSS). */
export function printBarcodeLabel(data: LabelData) {
  const showBarcode = data.codeType !== 'qr';
  const showQr = data.codeType !== 'barcode';
  const codesHtml = [showBarcode ? renderBarcodeSvg(data.barcode) : '', showQr ? renderQrSvg(data.barcode) : ''].join('');

  const labelHtml = `
    <div class="label">
      <div class="biz">${data.businessName}</div>
      <div class="name">${data.medicineName}</div>
      <div class="mrp">${data.mrp != null ? `MRP ₹${data.mrp.toFixed(2)} / ${data.unit}` : data.unit}</div>
      <div class="codes">${codesHtml}</div>
    </div>
  `.trim();

  const sheetHtml = Array.from({ length: Math.max(1, data.copies) }).map(() => labelHtml).join('');

  const win = window.open('', 'print_barcode_label', 'height=800,width=700');
  if (!win) return;

  win.document.open();
  win.document.write(`<!DOCTYPE html><html><head><title>${data.medicineName} — Label</title>${printCss}</head><body><div class="sheet">${sheetHtml}</div></body></html>`);
  win.document.close();
  win.focus();

  setTimeout(() => win.print(), 400);
}
