import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { InvoiceTemplateKey } from '@/shared/types';
import { TEMPLATES, DEFAULT_TEMPLATE_KEY } from '@/features/settings/business-setting/invoice-templates/registry';
import type { SampleInvoice } from '@/features/settings/business-setting/invoice-templates/sampleData';

const FONT_LINKS = `
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
`.trim();

const printCss = (pageSize: string) => `
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #e9ecf1; display: flex; justify-content: center; padding: 32px; font-family: 'Figtree', Arial, sans-serif; }
  @media print {
    body { background: #fff; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    @page { size: ${pageSize}; margin: 0; }
  }
</style>
`.trim();

/**
 * Renders the given invoice template to static HTML and prints it from a
 * separate popup window — printing the current tab in place (window.print()
 * + hide-everything-but-the-invoice CSS) is unreliable: the OS print dialog
 * is a native modal that can freeze automation/interaction on the main tab,
 * and any timing gap in what's mounted at print time shows up as a blank
 * page. A dedicated window sidesteps both (mirrors the proven pattern in
 * the sibling CRMSWEB app's printUtils.ts).
 */
export function printInvoiceTemplate(templateKey: InvoiceTemplateKey | undefined, data: SampleInvoice) {
  const meta = TEMPLATES[templateKey ?? DEFAULT_TEMPLATE_KEY] ?? TEMPLATES[DEFAULT_TEMPLATE_KEY];
  // 'pos' templates are thermal-roll receipts (80mm, 58mm, …) — their @page
  // width must match the roll, not A4, or the printer either clips the
  // content or leaves a huge blank margin. 96px/inch -> mm conversion so a
  // new roll width just needs a new registry entry, no branching here.
  const isThermal = meta.category === 'pos';
  const pageSize = isThermal ? `${Math.round(meta.printWidth / 3.7795)}mm auto` : meta.printWidth === 1123 ? 'A4 landscape' : 'A4';

  let bodyHtml: string;
  try {
    bodyHtml = renderToStaticMarkup(createElement(meta.Component, { data }));
  } catch (err) {
    console.error('Failed to render invoice template:', err);
    return;
  }

  const win = window.open('', 'print_invoice', 'height=1280,width=920');
  if (!win) return;

  win.document.open();
  win.document.write(`<!DOCTYPE html><html><head><title>Invoice-${data.invNo}</title>${FONT_LINKS}${printCss(pageSize)}</head><body>${bodyHtml}</body></html>`);
  win.document.close();
  win.focus();

  // Give fonts a moment to load before the print dialog captures layout.
  setTimeout(() => win.print(), 500);
}
