import type { ComponentType } from 'react';
import type { InvoiceTemplateKey } from '@/shared/types';
import type { SampleInvoice } from './sampleData';
import ClassicCorporate from './ClassicCorporate';
import MinimalistModern from './MinimalistModern';
import PharmaMedicalGreen from './PharmaMedicalGreen';
import BoldGradient from './BoldGradient';
import ThermalReceipt80mm from './ThermalReceipt80mm';
import ThermalReceipt58mm from './ThermalReceipt58mm';
import ElegantLetterhead from './ElegantLetterhead';
import A4LandscapeWholesale from './A4LandscapeWholesale';
import HalfPageCompact from './HalfPageCompact';
import WholesaleGstSlab from './WholesaleGstSlab';
import WholesaleSlateTable from './WholesaleSlateTable';
import WholesaleLedgerClassic from './WholesaleLedgerClassic';
import WholesaleTealBanner from './WholesaleTealBanner';

export interface TemplateMeta {
  label: string;
  description: string;
  printWidth: number;
  category: 'gst' | 'pos' | 'wholesale';
  Component: ComponentType<{ data: SampleInvoice }>;
}

/** Single source of truth for the 8 invoice print formats — shared by the
 *  Business Settings picker (tabs/InvoiceTemplates.tsx) and the real Print
 *  Invoice action (features/invoice), so both always list the same set. */
export const TEMPLATES: Record<InvoiceTemplateKey, TemplateMeta> = {
  'classic-corporate': { label: 'Classic Corporate', description: 'Navy banner header with meta strip & signature block.', printWidth: 794, category: 'gst', Component: ClassicCorporate },
  'minimalist-modern': { label: 'Minimalist Modern', description: 'Clean spacious layout with a teal accent.', printWidth: 794, category: 'gst', Component: MinimalistModern },
  'pharma-green': { label: 'Pharma Medical Green', description: 'Medical-themed green design with an Rx badge for prescription items.', printWidth: 794, category: 'gst', Component: PharmaMedicalGreen },
  'bold-gradient': { label: 'Bold Gradient', description: 'Purple-to-blue gradient hero with a floating summary card.', printWidth: 794, category: 'gst', Component: BoldGradient },
  'elegant-letterhead': { label: 'Elegant Letterhead', description: 'Formal serif letterhead with a double-rule border.', printWidth: 794, category: 'gst', Component: ElegantLetterhead },
  'thermal-80mm': { label: 'Thermal Receipt (80mm)', description: 'Monospace POS receipt format for 80mm thermal printers.', printWidth: 302, category: 'pos', Component: ThermalReceipt80mm },
  'thermal-58mm': { label: 'Thermal Receipt (58mm)', description: 'Narrower stacked-layout receipt format for 58mm thermal printers.', printWidth: 219, category: 'pos', Component: ThermalReceipt58mm },
  'a4-wholesale': { label: 'A4 Wholesale (Landscape)', description: 'Wide B2B format with MRP, trade rate & scheme discount columns for distributor billing.', printWidth: 1123, category: 'wholesale', Component: A4LandscapeWholesale },
  'half-page-compact': { label: 'Half-Page Compact', description: 'Short, dense retail format for quick counter sales.', printWidth: 794, category: 'gst', Component: HalfPageCompact },
  'wholesale-gst-slab': { label: 'Wholesale GST Slab', description: 'Distributor-style landscape bill with Qty/Free/Pack columns and a 5/12/18/28% GST-slab breakup table.', printWidth: 1123, category: 'wholesale', Component: WholesaleGstSlab },
  'wholesale-slate-table': { label: 'Wholesale Slate Table', description: 'Dark slate header with a dense landscape item table for distributor billing.', printWidth: 1123, category: 'wholesale', Component: WholesaleSlateTable },
  'wholesale-ledger-classic': { label: 'Wholesale Ledger Classic', description: 'Serif double-border ledger look for traditional distributor bills.', printWidth: 1123, category: 'wholesale', Component: WholesaleLedgerClassic },
  'wholesale-teal-banner': { label: 'Wholesale Teal Banner', description: 'Modern teal banner header with pill badges and a grand-total card.', printWidth: 1123, category: 'wholesale', Component: WholesaleTealBanner },
};

export const TEMPLATE_ORDER: InvoiceTemplateKey[] = ['classic-corporate', 'minimalist-modern', 'pharma-green', 'bold-gradient', 'elegant-letterhead', 'half-page-compact', 'thermal-80mm', 'thermal-58mm', 'a4-wholesale', 'wholesale-gst-slab', 'wholesale-slate-table', 'wholesale-ledger-classic', 'wholesale-teal-banner'];

export const DEFAULT_TEMPLATE_KEY: InvoiceTemplateKey = 'classic-corporate';
